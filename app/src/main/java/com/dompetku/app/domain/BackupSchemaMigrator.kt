package com.dompetku.app.domain

import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

sealed class MigrationResult {
    data class Success(
        val migratedPayloadJson: String,
        val transactionCount: Int,
        val sourceSchemaVersion: Int,
        val exportedAtEpochMs: Long?
    ) : MigrationResult()

    data class Error(
        val code: MigrationErrorCode,
        val detail: String,
        val detectedVersion: Int? = null
    ) : MigrationResult()
}

enum class MigrationErrorCode {
    CORRUPT_JSON,
    CHECKSUM_MISMATCH,
    NEWER_SCHEMA,
    MISSING_REQUIRED_FIELDS
}

object BackupSchemaMigrator {

    const val CURRENT_SCHEMA_VERSION = 2

    private val DEFAULT_SUBCATEGORIES: Map<String, List<String>> = mapOf(
        "c_food" to listOf("Makan Siang", "Makan Malam", "Sarapan", "Minuman", "Masak di Rumah"),
        "c_ck_17" to listOf("Kopi", "Jajan", "Snack", "Minuman"),
        "c_trans" to listOf("GoRide", "GoCar", "Bensin", "Parkir", "Tiket KAI", "Cuci Motor"),
        "c_shop" to listOf("Kebutuhan Harian", "Belanja Bulanan", "Perabot"),
        "c_bill" to listOf("Listrik", "Internet / WiFi", "Air"),
        "c_fun" to listOf("Top Up Game", "Streaming", "Nonton"),
        "c_ck_33" to listOf("Kos", "Perawatan Rumah"),
        "c_laundry" to listOf("Cuci Setrika", "Cuci Kilat"),
        "c_health" to listOf("BPJS", "Apotek / Obat", "Dokter"),
        "c_ck_37" to listOf("Pulsa", "Paket Data"),
        "c_salary" to listOf("Gaji Bulanan", "Tunjangan"),
        "c_bonus" to listOf("Konsinyering", "Beras", "Insentif"),
        "c_transfer_in" to listOf("Keluarga", "Reimburse", "Transfer")
    )

    fun sha256Hex(input: String): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(input.toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }

    fun wrapWithEnvelope(
        payloadJson: String,
        appVersion: String = "2.0.0",
        exportedAtEpochMs: Long = System.currentTimeMillis()
    ): String {
        val payloadObj = JSONObject(payloadJson)
        payloadObj.put("schemaVersion", CURRENT_SCHEMA_VERSION)
        val canonicalPayload = payloadObj.toString()
        val envelope = JSONObject().apply {
            put("schemaVersion", CURRENT_SCHEMA_VERSION)
            put("appVersion", appVersion)
            put("exportedAtEpochMs", exportedAtEpochMs)
            put("checksumSha256", sha256Hex(canonicalPayload))
            put("payload", payloadObj)
        }
        return envelope.toString(2)
    }

    fun validateAndMigrate(
        rawJson: String,
        zoneId: ZoneId = ZoneId.systemDefault()
    ): MigrationResult {
        val root = try {
            JSONObject(rawJson)
        } catch (e: Exception) {
            return MigrationResult.Error(MigrationErrorCode.CORRUPT_JSON, e.message ?: "Invalid JSON")
        }

        val exportedAt = if (root.has("exportedAtEpochMs") && !root.isNull("exportedAtEpochMs")) {
            root.optLong("exportedAtEpochMs", 0L).takeIf { it > 0L }
        } else null

        val sourceVersion = root.optInt("schemaVersion", 1)
        if (sourceVersion > CURRENT_SCHEMA_VERSION) {
            return MigrationResult.Error(
                code = MigrationErrorCode.NEWER_SCHEMA,
                detail = "Unsupported schema version $sourceVersion",
                detectedVersion = sourceVersion
            )
        }

        val payload: JSONObject = if (root.has("payload") && root.optJSONObject("payload") != null) {
            val inner = root.getJSONObject("payload")
            val expectedHash = root.optString("checksumSha256", "")
            if (expectedHash.isNotBlank()) {
                val actualHash = sha256Hex(inner.toString())
                if (!expectedHash.equals(actualHash, ignoreCase = true)) {
                    return MigrationResult.Error(MigrationErrorCode.CHECKSUM_MISMATCH, "SHA-256 mismatch")
                }
            }
            inner
        } else {
            root
        }

        val pockets = payload.optJSONArray("pockets")
        val transactions = payload.optJSONArray("transactions")
        if (pockets == null || transactions == null) {
            return MigrationResult.Error(
                code = MigrationErrorCode.MISSING_REQUIRED_FIELDS,
                detail = "Missing pockets or transactions array"
            )
        }

        val migrated = migratePayloadToV2(payload, zoneId)
        return MigrationResult.Success(
            migratedPayloadJson = migrated.toString(),
            transactionCount = migrated.getJSONArray("transactions").length(),
            sourceSchemaVersion = sourceVersion,
            exportedAtEpochMs = exportedAt
        )
    }

    fun migratePayloadToV2(payload: JSONObject, zoneId: ZoneId = ZoneId.systemDefault()): JSONObject {
        val out = JSONObject(payload.toString())
        out.put("schemaVersion", CURRENT_SCHEMA_VERSION)

        val txs = out.optJSONArray("transactions") ?: JSONArray()
        for (i in 0 until txs.length()) {
            val tx = txs.optJSONObject(i) ?: continue
            if (!tx.has("timestampEpochMs") || tx.optLong("timestampEpochMs", 0L) <= 0L) {
                val dateStr = tx.optString("date", "")
                val timeStr = tx.optString("time", "12:00").ifBlank { "12:00" }
                tx.put("timestampEpochMs", parseDateTimeToEpochMs(dateStr, timeStr, zoneId))
            }
            if (!tx.has("subcat")) tx.put("subcat", "")
            if (!tx.has("tags")) tx.put("tags", JSONArray())
        }

        val cats = out.optJSONArray("categories") ?: JSONArray()
        val seededFlag = out.optBoolean("subcategoriesSeeded", false)
        val observedSubcats = mutableMapOf<String, LinkedHashSet<String>>()
        for (i in 0 until txs.length()) {
            val tx = txs.optJSONObject(i) ?: continue
            val cid = tx.optString("categoryId", "")
            val sub = tx.optString("subcat", "").trim()
            if (cid.isNotBlank() && sub.isNotBlank()) {
                observedSubcats.getOrPut(cid) { LinkedHashSet() }.add(sub)
            }
        }

        for (i in 0 until cats.length()) {
            val cat = cats.optJSONObject(i) ?: continue
            val cid = cat.optString("id", "c_$i")
            if (!cat.has("sortOrder")) cat.put("sortOrder", i)
            if (!cat.has("archived")) cat.put("archived", false)

            val subArr = cat.optJSONArray("subcategories") ?: JSONArray()
            val existingNames = mutableSetOf<String>()
            for (j in 0 until subArr.length()) {
                val subObj = subArr.optJSONObject(j) ?: continue
                existingNames.add(subObj.optString("name", "").trim().lowercase())
                if (!subObj.has("archived")) subObj.put("archived", false)
            }

            if (!seededFlag && subArr.length() == 0) {
                DEFAULT_SUBCATEGORIES[cid].orEmpty().forEachIndexed { idx, name ->
                    if (existingNames.add(name.lowercase())) {
                        subArr.put(JSONObject().apply {
                            put("id", "sub_${cid}_$idx")
                            put("name", name)
                            put("archived", false)
                        })
                    }
                }
            }
            observedSubcats[cid]?.forEachIndexed { idx, name ->
                if (existingNames.add(name.lowercase())) {
                    subArr.put(JSONObject().apply {
                        put("id", "sub_${cid}_obs_$idx")
                        put("name", name)
                        put("archived", false)
                    })
                }
            }
            cat.put("subcategories", subArr)
        }
        out.put("categories", cats)
        out.put("subcategoriesSeeded", true)

        val oldBudgets = out.optJSONObject("budgets") ?: JSONObject()
        if (!oldBudgets.has("byTimeframe")) {
            val legacyOverall = oldBudgets.optLong("overall", 0L)
            val legacyByCat = oldBudgets.optJSONObject("byCategory") ?: JSONObject()
            val byTf = JSONObject().apply {
                put("daily", JSONObject().apply { put("overall", 0L); put("byCategory", JSONObject()) })
                put("weekly", JSONObject().apply { put("overall", 0L); put("byCategory", JSONObject()) })
                put("monthly", JSONObject().apply {
                    put("overall", legacyOverall)
                    put("byCategory", JSONObject(legacyByCat.toString()))
                })
                put("three_months", JSONObject().apply { put("overall", 0L); put("byCategory", JSONObject()) })
                put("yearly", JSONObject().apply { put("overall", 0L); put("byCategory", JSONObject()) })
            }
            out.put("budgets", JSONObject().apply { put("byTimeframe", byTf) })
        }

        if (!out.has("smartDefaults")) {
            out.put("smartDefaults", JSONObject().apply { put("lastSubcategoryByCategory", JSONObject()) })
        }
        if (!out.has("backupMeta")) {
            out.put("backupMeta", JSONObject().apply {
                put("lastDriveBackupAt", 0L)
                put("lastLocalBackupAt", 0L)
            })
        }
        if (!out.has("recurring")) out.put("recurring", JSONArray())
        if (!out.has("debts")) out.put("debts", JSONArray())
        if (!out.has("settings")) {
            out.put("settings", JSONObject().apply {
                put("dark", false)
                put("currency", "IDR")
                put("reminderTime", "20:00")
                put("pin", "")
            })
        }
        return out
    }

    private fun parseDateTimeToEpochMs(dateStr: String, timeStr: String, zoneId: ZoneId): Long {
        return try {
            val date = LocalDate.parse(dateStr.trim())
            val parts = timeStr.trim().split(":")
            val hour = parts.getOrNull(0)?.toIntOrNull()?.coerceIn(0, 23) ?: 12
            val minute = parts.getOrNull(1)?.toIntOrNull()?.coerceIn(0, 59) ?: 0
            LocalDateTime.of(date, LocalTime.of(hour, minute)).atZone(zoneId).toInstant().toEpochMilli()
        } catch (_: Exception) {
            System.currentTimeMillis()
        }
    }
}
