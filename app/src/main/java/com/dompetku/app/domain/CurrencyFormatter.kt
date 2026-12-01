package com.dompetku.app.domain

import java.text.DecimalFormat
import java.text.DecimalFormatSymbols
import java.util.Locale
import kotlin.math.abs

data class FormattedInput(
    val displayText: String,
    val cursorPosition: Int,
    val rawValue: Long
)

object CurrencyFormatter {
    private val ID_LOCALE = Locale("id", "ID")
    private const val MAX_DIGITS = 15

    private fun newIntegerFormat(): DecimalFormat {
        val symbols = DecimalFormatSymbols(ID_LOCALE).apply {
            groupingSeparator = '.'
            decimalSeparator = ','
        }
        return DecimalFormat("#,##0", symbols).apply {
            isGroupingUsed = true
            maximumFractionDigits = 0
        }
    }

    fun formatNumber(amount: Long): String {
        val sign = if (amount < 0L) "-" else ""
        return sign + newIntegerFormat().format(abs(amount))
    }

    fun formatIdr(amount: Long, showPlusSign: Boolean = false): String {
        val formattedAbs = newIntegerFormat().format(abs(amount))
        return when {
            amount < 0L -> "-Rp $formattedAbs"
            amount > 0L && showPlusSign -> "+Rp $formattedAbs"
            else -> "Rp $formattedAbs"
        }
    }

    fun formatCompactIdr(amount: Long): String {
        val sign = if (amount < 0L) "-" else ""
        val absVal = abs(amount).toDouble()
        return when {
            absVal >= 1_000_000_000.0 -> {
                val num = String.format(ID_LOCALE, "%.1f", absVal / 1_000_000_000.0)
                "${sign}Rp ${num}M"
            }
            absVal >= 1_000_000.0 -> {
                val num = String.format(ID_LOCALE, "%.1f", absVal / 1_000_000.0)
                "${sign}Rp ${num}jt"
            }
            absVal >= 1_000.0 -> {
                val num = String.format(ID_LOCALE, "%.0f", absVal / 1_000.0)
                "${sign}Rp ${num}rb"
            }
            else -> formatIdr(amount)
        }
    }

    fun parseRawAmount(input: String, allowNegative: Boolean = false): Long {
        if (input.isBlank()) return 0L
        val trimmed = input.trim()
        val isNegative = allowNegative && trimmed.startsWith("-")
        val digitsOnly = buildString {
            for (ch in trimmed) {
                if (ch in '0'..'9') append(ch)
            }
        }
        val cleaned = digitsOnly.trimStart('0').take(MAX_DIGITS)
        if (cleaned.isEmpty()) return 0L
        val magnitude = cleaned.toLongOrNull() ?: 0L
        return if (isNegative) -magnitude else magnitude
    }

    fun formatInputWithCursor(
        rawText: String,
        cursorPos: Int,
        allowNegative: Boolean = false
    ): FormattedInput {
        val safeCursor = cursorPos.coerceIn(0, rawText.length)
        val hasMinus = allowNegative && rawText.trimStart().startsWith("-")

        var digitsBeforeCursor = 0
        val rawDigits = StringBuilder()
        for (i in rawText.indices) {
            val ch = rawText[i]
            if (ch in '0'..'9') {
                rawDigits.append(ch)
                if (i < safeCursor) digitsBeforeCursor++
            }
        }

        if (rawDigits.isEmpty()) {
            return if (hasMinus) {
                FormattedInput(displayText = "-", cursorPosition = 1, rawValue = 0L)
            } else {
                FormattedInput(displayText = "", cursorPosition = 0, rawValue = 0L)
            }
        }

        val rawDigitsStr = rawDigits.toString()
        val firstNonZero = rawDigitsStr.indexOfFirst { it != '0' }
        val (cleanDigits, strippedZeros) = if (firstNonZero == -1) {
            "0" to (rawDigitsStr.length - 1)
        } else {
            rawDigitsStr.substring(firstNonZero) to firstNonZero
        }

        val cappedDigits = cleanDigits.take(MAX_DIGITS)
        val adjustedDigitsBeforeCursor = (digitsBeforeCursor - strippedZeros).coerceIn(0, cappedDigits.length)

        val magnitude = cappedDigits.toLongOrNull() ?: 0L
        val formattedAbs = newIntegerFormat().format(magnitude)
        val display = if (hasMinus) "-$formattedAbs" else formattedAbs

        var newCursor = if (hasMinus && display.startsWith("-")) 1 else 0
        if (adjustedDigitsBeforeCursor > 0) {
            var seenDigits = 0
            for (i in display.indices) {
                if (display[i] in '0'..'9') {
                    seenDigits++
                    if (seenDigits == adjustedDigitsBeforeCursor) {
                        newCursor = i + 1
                        break
                    }
                }
            }
        }

        val rawValue = if (hasMinus) -magnitude else magnitude
        return FormattedInput(
            displayText = display,
            cursorPosition = newCursor.coerceIn(0, display.length),
            rawValue = rawValue
        )
    }
}
