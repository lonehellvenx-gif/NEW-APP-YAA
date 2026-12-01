package com.dompetku.app.domain

import org.junit.Assert.assertEquals
import org.junit.Test

class CurrencyFormatterTest {

    @Test
    fun formatIdr_usesIndonesianThousandDots() {
        assertEquals("Rp 0", CurrencyFormatter.formatIdr(0L))
        assertEquals("Rp 1.250.000", CurrencyFormatter.formatIdr(1_250_000L))
        assertEquals("+Rp 6.718.720", CurrencyFormatter.formatIdr(6_718_720L, showPlusSign = true))
        assertEquals("-Rp 45.500", CurrencyFormatter.formatIdr(-45_500L))
    }

    @Test
    fun formatInputWithCursor_insertsSeparatorsAndPreservesEndCursor() {
        val res = CurrencyFormatter.formatInputWithCursor("1250000", cursorPos = 7)
        assertEquals("1.250.000", res.displayText)
        assertEquals(9, res.cursorPosition)
        assertEquals(1_250_000L, res.rawValue)
    }

    @Test
    fun formatInputWithCursor_preservesMiddleCursorOnInsert() {
        val res = CurrencyFormatter.formatInputWithCursor("125.000", cursorPos = 3)
        assertEquals("125.000", res.displayText)
        assertEquals(3, res.cursorPosition)
        assertEquals(125_000L, res.rawValue)

        val res2 = CurrencyFormatter.formatInputWithCursor("1259.000", cursorPos = 4)
        assertEquals("1.259.000", res2.displayText)
        assertEquals(5, res2.cursorPosition)
        assertEquals(1_259_000L, res2.rawValue)
    }

    @Test
    fun formatInputWithCursor_rejectsNonDigits_stripsLeadingZeros_andHandlesPaste() {
        val pasted = CurrencyFormatter.formatInputWithCursor("Rp 001.250.000,abc", cursorPos = 18)
        assertEquals("1.250.000", pasted.displayText)
        assertEquals(9, pasted.cursorPosition)
        assertEquals(1_250_000L, pasted.rawValue)

        val zeros = CurrencyFormatter.formatInputWithCursor("0000", cursorPos = 4)
        assertEquals("0", zeros.displayText)
        assertEquals(1, zeros.cursorPosition)
        assertEquals(0L, zeros.rawValue)

        val empty = CurrencyFormatter.formatInputWithCursor("abc", cursorPos = 3)
        assertEquals("", empty.displayText)
        assertEquals(0, empty.cursorPosition)
        assertEquals(0L, empty.rawValue)
    }

    @Test
    fun formatInputWithCursor_allowsNegativeOnlyWhenEnabled() {
        val disallowed = CurrencyFormatter.formatInputWithCursor("-50000", cursorPos = 6, allowNegative = false)
        assertEquals("50.000", disallowed.displayText)
        assertEquals(50_000L, disallowed.rawValue)

        val allowed = CurrencyFormatter.formatInputWithCursor("-50000", cursorPos = 6, allowNegative = true)
        assertEquals("-50.000", allowed.displayText)
        assertEquals(7, allowed.cursorPosition)
        assertEquals(-50_000L, allowed.rawValue)
    }
}
