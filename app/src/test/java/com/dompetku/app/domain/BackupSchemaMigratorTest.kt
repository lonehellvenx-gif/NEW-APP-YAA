package com.dompetku.app.domain

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.ZoneId

class BackupSchemaMigratorTest {

    private val jakarta = ZoneId.of("Asia/Jakarta")

    private val sampleV1Json = """
        {
          "pockets": [
            {"id": "p_cash", "name": "Tunai", "icon": "💵", "color": "#0B6E4F", "initialBalance": 0, "archived": false, "shared": false}
          ],
          "categories": [
            {"id": "c_food", "name": "Makanan", "type": "expense", "icon": "🍜", "color": "#F97316"}
          ],
          "transactions": [
            {"id": "t_1", "date": "2026-11-30", "time": "12:30", "type": "expense", "amount": 25000, "pocketId": "p_cash", "categoryId": "c_food", "subcat": "Makan Siang", "note": "Nasi Padang", "tags": ["#kantor"]}
          ],
          "budgets": {
            "overall": 4500000,
            "byCategory": {"c_food": 1500000}
          }
        }
    """.trimIndent()

    @Test
    fun migratesV1ToV2_preservingTransactionsBudgetsAndSeedingSubcategories() {
        val result = BackupSchemaMigrator.validateAndMigrate(sampleV1Json, jakarta)
        assertTrue(result is MigrationResult.Success)
        val ok = result as MigrationResult.Success
        assertEquals(1, ok.sourceSchemaVersion)
        assertEquals(1, ok.transactionCount)

        val migrated = JSONObject(ok.migratedPayloadJson)
        assertEquals(2, migrated.getInt("schemaVersion"))

        val tx0 = migrated.getJSONArray("transactions").getJSONObject(0)
        assertTrue(tx0.getLong("timestampEpochMs") > 0L)
        assertEquals(25000L, tx0.getLong("amount"))

        val monthlyBudget = migrated.getJSONObject("budgets").getJSONObject("byTimeframe").getJSONObject("monthly")
        assertEquals(4500000L, monthlyBudget.getLong("overall"))
        assertEquals(1500000L, monthlyBudget.getJSONObject("byCategory").getLong("c_food"))

        val cat0 = migrated.getJSONArray("categories").getJSONObject(0)
        assertTrue(cat0.getJSONArray("subcategories").length() >= 1)
    }

    @Test
    fun envelopeRoundTrip_validatesChecksum_andDetectsTampering() {
        val migrated = (BackupSchemaMigrator.validateAndMigrate(sampleV1Json, jakarta) as MigrationResult.Success).migratedPayloadJson
        val wrapped = BackupSchemaMigrator.wrapWithEnvelope(migrated, appVersion = "2.0.0", exportedAtEpochMs = 1796083200000L)

        val restored = BackupSchemaMigrator.validateAndMigrate(wrapped, jakarta)
        assertTrue(restored is MigrationResult.Success)

        val tampered = wrapped.replace("25000", "99999")
        val failed = BackupSchemaMigrator.validateAndMigrate(tampered, jakarta)
        assertTrue(failed is MigrationResult.Error)
        assertEquals(MigrationErrorCode.CHECKSUM_MISMATCH, (failed as MigrationResult.Error).code)
    }

    @Test
    fun rejectsCorruptJsonAndNewerSchemaVersion() {
        val corrupt = BackupSchemaMigrator.validateAndMigrate("{broken json", jakarta)
        assertTrue(corrupt is MigrationResult.Error)
        assertEquals(MigrationErrorCode.CORRUPT_JSON, (corrupt as MigrationResult.Error).code)

        val future = BackupSchemaMigrator.validateAndMigrate("""{"schemaVersion": 99, "pockets": [], "transactions": []}""", jakarta)
        assertTrue(future is MigrationResult.Error)
        assertEquals(MigrationErrorCode.NEWER_SCHEMA, (future as MigrationResult.Error).code)
    }
}
