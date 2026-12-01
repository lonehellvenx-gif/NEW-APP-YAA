package com.dompetku.app.domain

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import java.time.LocalDate
import kotlin.math.roundToInt

enum class BudgetStatus { UNSET, NORMAL, WARNING, EXCEEDED }

data class BudgetTxRecord(
    val id: String,
    val type: String,
    val amount: Long,
    val categoryId: String?,
    val dateIso: String,
    val timestampEpochMs: Long? = null
)

data class TimeframeBudgetConfig(
    val overall: Long = 0L,
    val byCategory: Map<String, Long> = emptyMap()
)

data class CategoryBudgetProgress(
    val categoryId: String,
    val spent: Long,
    val limit: Long,
    val remaining: Long,
    val percentUsed: Int,
    val status: BudgetStatus
)

data class BudgetEvaluation(
    val timeframe: Timeframe,
    val range: ResolvedDateRange,
    val overallSpent: Long,
    val overallLimit: Long,
    val overallRemaining: Long,
    val overallPercentUsed: Int,
    val overallStatus: BudgetStatus,
    val categories: List<CategoryBudgetProgress>
) {
    val isAnyExceeded: Boolean
        get() = overallStatus == BudgetStatus.EXCEEDED || categories.any { it.status == BudgetStatus.EXCEEDED }
}

object BudgetCalculator {

    fun classifyStatus(spent: Long, limit: Long): BudgetStatus {
        if (limit <= 0L) return BudgetStatus.UNSET
        if (spent > limit) return BudgetStatus.EXCEEDED
        val ratioPct = (spent.toDouble() / limit.toDouble()) * 100.0
        return if (ratioPct >= 80.0) BudgetStatus.WARNING else BudgetStatus.NORMAL
    }

    fun percentUsed(spent: Long, limit: Long): Int {
        if (limit <= 0L) return 0
        return ((spent.toDouble() / limit.toDouble()) * 100.0).roundToInt().coerceAtLeast(0)
    }

    fun evaluate(
        timeframe: Timeframe,
        range: ResolvedDateRange,
        config: TimeframeBudgetConfig,
        transactions: List<BudgetTxRecord>
    ): BudgetEvaluation {
        val activeExpenses = transactions.filter { tx ->
            tx.type == TransactionType.EXPENSE.wireKey && isInRange(tx, range)
        }

        val overallSpent = activeExpenses.sumOf { it.amount.coerceAtLeast(0L) }
        val overallLimit = config.overall.coerceAtLeast(0L)
        val overallRemaining = overallLimit - overallSpent
        val overallPct = percentUsed(overallSpent, overallLimit)
        val overallStatus = classifyStatus(overallSpent, overallLimit)

        val spentByCategory = mutableMapOf<String, Long>()
        for (tx in activeExpenses) {
            val cid = tx.categoryId ?: continue
            spentByCategory[cid] = (spentByCategory[cid] ?: 0L) + tx.amount.coerceAtLeast(0L)
        }

        val categoryProgress = config.byCategory
            .filterValues { it > 0L }
            .map { (cid, limit) ->
                val spent = spentByCategory[cid] ?: 0L
                CategoryBudgetProgress(
                    categoryId = cid,
                    spent = spent,
                    limit = limit,
                    remaining = limit - spent,
                    percentUsed = percentUsed(spent, limit),
                    status = classifyStatus(spent, limit)
                )
            }
            .sortedByDescending { it.percentUsed }

        return BudgetEvaluation(
            timeframe = timeframe,
            range = range,
            overallSpent = overallSpent,
            overallLimit = overallLimit,
            overallRemaining = overallRemaining,
            overallPercentUsed = overallPct,
            overallStatus = overallStatus,
            categories = categoryProgress
        )
    }

    private fun isInRange(tx: BudgetTxRecord, range: ResolvedDateRange): Boolean {
        val ts = tx.timestampEpochMs
        if (ts != null && ts > 0L) return range.containsEpochMs(ts)
        return try {
            range.contains(LocalDate.parse(tx.dateIso))
        } catch (_: Exception) {
            false
        }
    }

    fun observe(
        timeframeFlow: Flow<Timeframe>,
        activeDateFlow: Flow<LocalDate>,
        configMapFlow: Flow<Map<Timeframe, TimeframeBudgetConfig>>,
        transactionsFlow: Flow<List<BudgetTxRecord>>,
        resolver: DateRangeResolver
    ): Flow<BudgetEvaluation> {
        return combine(timeframeFlow, activeDateFlow, configMapFlow, transactionsFlow) { tf, date, cfgMap, txs ->
            val range = resolver.resolve(tf, stepOffset = 0, anchorDate = date)
            val cfg = cfgMap[tf] ?: TimeframeBudgetConfig()
            evaluate(tf, range, cfg, txs)
        }
    }
}
