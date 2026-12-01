package com.dompetku.app.export

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.ByteArrayInputStream
import java.util.zip.ZipInputStream

class XlsxWriterTest {

    @Test
    fun generatesValidOoxmlArchiveWithSummaryAndFrozenTransactionsSheet() {
        val report = ExportReportData(
            reportTitle = "Laporan Keuangan DompetKu",
            periodLabel = "01 Des 2026",
            exportedAtLabel = "01/12/2026 08:00",
            totalIncome = 6_718_720L,
            totalExpense = 125_000L,
            netCashFlow = 6_593_720L,
            totalBalance = 12_000_000L,
            totalTransfers = 1_000_000L,
            totalInvestmentIn = 0L,
            totalInvestmentOut = 0L,
            periodSummaries = listOf(PeriodSummaryRow("2026-12", 6_718_720L, 125_000L, 6_593_720L)),
            transactions = listOf(
                ExportTransactionRow(
                    dateIso = "2026-12-01",
                    timeHm = "07:30",
                    typeLabel = "Pengeluaran",
                    rawType = "expense",
                    categoryName = "Makanan",
                    subcategoryName = "Sarapan",
                    pocketName = "Tunai",
                    toPocketName = "",
                    amount = 125_000L,
                    note = "Kopi & Roti <Pagi>",
                    tags = "#harian"
                )
            )
        )

        val bytes = XlsxWriter.generateBytes(report)
        assertTrue(bytes.size > 500)

        val entries = mutableMapOf<String, String>()
        ZipInputStream(ByteArrayInputStream(bytes)).use { zis ->
            var entry = zis.nextEntry
            while (entry != null) {
                entries[entry.name] = zis.bufferedReader(Charsets.UTF_8).readText()
                zis.closeEntry()
                entry = zis.nextEntry
            }
        }

        assertTrue(entries.containsKey("[Content_Types].xml"))
        assertTrue(entries.containsKey("_rels/.rels"))
        assertTrue(entries.containsKey("xl/workbook.xml"))
        assertTrue(entries.containsKey("xl/_rels/workbook.xml.rels"))
        assertTrue(entries.containsKey("xl/styles.xml"))
        assertTrue(entries.containsKey("xl/worksheets/sheet1.xml"))
        assertTrue(entries.containsKey("xl/worksheets/sheet2.xml"))

        val sheet1 = entries.getValue("xl/worksheets/sheet1.xml")
        assertTrue(sheet1.contains("6718720"))
        assertTrue(sheet1.contains("SUM(B"))

        val sheet2 = entries.getValue("xl/worksheets/sheet2.xml")
        assertTrue(sheet2.contains("state=\"frozen\""))
        assertTrue(sheet2.contains("Kopi &amp; Roti &lt;Pagi&gt;"))
        assertTrue(sheet2.contains("<v>125000</v>"))
    }

    @Test
    fun excelDateSerialMatchesStandard1900Epoch() {
        assertEquals(46357L, XlsxWriter.parseExcelDateSerial("2026-12-01"))
        assertEquals(0.5, XlsxWriter.parseExcelTimeSerial("12:00")!!, 0.0001)
    }
}
