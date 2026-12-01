package com.dompetku.app.domain

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Clock
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZonedDateTime

class BudgetCalculatorTest {

    private val jakarta = ZoneId.of("Asia/Jakarta")

    private fun makeResolver(iso: String): DateRangeResolver {
        val clock = Clock.fixed(ZonedDateTime.parse(iso).toInstant(), jakarta)
        return DateRangeResolver(clock = clock, zoneIdProvider = { jakarta })
    }

    @Test
    fun classifyStatus_thresholdsNormalWarningAndExceeded() {
        assertEquals(BudgetStatus.UNSET, BudgetCalculator.classifyStatus(50_000L, 0L))
        assertEquals(BudgetStatus.NORMAL, BudgetCalculator.classifyStatus(79_000L, 100_000L))
        assertEquals(BudgetStatus.WARNING, BudgetCalculator.classifyStatus(80_000L, 100_000L))
        assertEquals(BudgetStatus.WARNING, BudgetCalculator.classifyStatus(100_000L, 100_000L))
        assertEquals(BudgetStatus.EXCEEDED, BudgetCalculator.classifyStatus(100_001L, 100_000L))
    }

    @Test
    fun evaluatesPerTimeframeIndependently_andExcludesTransfersAndIncome() {
        val resolver = makeResolver("2026-12-01T10:00:00+07:00")
        val dailyRange = resolver.resolve(Timeframe.DAILY)
        val monthlyRange = resolver.resolve(Timeframe.MONTHLY)

        val txs = listOf(
            BudgetTxRecord("1", "expense", 85_000L, "c_food", "2026-12-01"),
            BudgetTxRecord("2", "income", 5_000_000L, "c_salary", "2026-12-01"),
            BudgetTxRecord("3", "transfer", 1_000_000L, null, "2026-12-01"),
            BudgetTxRecord("4", "expense", 300_000L, "c_food", "2026-12-05")
        )

        val dailyEval = BudgetCalculator.evaluate(
            Timeframe.DAILY,
            dailyRange,
            TimeframeBudgetConfig(overall = 100_000L, byCategory = mapOf("c_food" to 80_000L)),
            txs
        )
        assertEquals(85_000L, dailyEval.overallSpent)
        assertEquals(15_000L, dailyEval.overallRemaining)
        assertEquals(85, dailyEval.overallPercentUsed)
        assertEquals(BudgetStatus.WARNING, dailyEval.overallStatus)
        assertTrue(dailyEval.isAnyExceeded)

        val monthlyEval = BudgetCalculator.evaluate(
            Timeframe.MONTHLY,
            monthlyRange,
            TimeframeBudgetConfig(overall = 4_500_000L),
            txs
        )
        assertEquals(385_000L, monthlyEval.overallSpent)
        assertEquals(BudgetStatus.NORMAL, monthlyEval.overallStatus)
        assertFalse(monthlyEval.isAnyExceeded)
    }

    @Test
    fun reactiveFlow_resetsProgressAutomaticallyOnMidnightRollover() = runTest {
        val resolver = makeResolver("2026-12-01T23:55:00+07:00")
        val tfFlow = MutableStateFlow(Timeframe.DAILY)
        val dateFlow = MutableStateFlow(LocalDate.of(2026, 12, 1))
        val cfgFlow = MutableStateFlow(mapOf(Timeframe.DAILY to TimeframeBudgetConfig(overall = 100_000L)))
        val txFlow = MutableStateFlow(listOf(BudgetTxRecord("1", "expense", 120_000L, "c_food", "2026-12-01")))

        val flow = BudgetCalculator.observe(tfFlow, dateFlow, cfgFlow, txFlow, resolver)

        val beforeMidnight = flow.first()
        assertEquals(120_000L, beforeMidnight.overallSpent)
        assertEquals(BudgetStatus.EXCEEDED, beforeMidnight.overallStatus)

        dateFlow.value = LocalDate.of(2026, 12, 2)
        val afterMidnight = flow.first()
        assertEquals(0L, afterMidnight.overallSpent)
        assertEquals(100_000L, afterMidnight.overallLimit)
        assertEquals(100_000L, afterMidnight.overallRemaining)
        assertEquals(BudgetStatus.NORMAL, afterMidnight.overallStatus)
    }
}
