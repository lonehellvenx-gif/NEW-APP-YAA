package com.dompetku.app.backup

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import com.dompetku.app.R
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.common.api.Scope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.SocketTimeoutException
import java.net.URL
import java.net.UnknownHostException
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter

data class DriveBackupFile(
    val id: String,
    val name: String,
    val modifiedTime: String,
    val sizeBytes: Long
) {
    fun toJson(): JSONObject = JSONObject().apply {
        put("id", id)
        put("name", name)
        put("modifiedTime", modifiedTime)
        put("sizeBytes", sizeBytes)
    }
}

sealed class DriveOpResult<out T> {
    data class Success<T>(val value: T) : DriveOpResult<T>()
    data class Failure(val code: String, val userMessage: String) : DriveOpResult<Nothing>()
}

class GoogleDriveBackupManager(private val context: Context) {

    companion object {
        const val DRIVE_APPDATA_SCOPE = "https://www.googleapis.com/auth/drive.appdata"
        const val MAX_BACKUP_BYTES = 15L * 1024L * 1024L
        const val MAX_BACKUPS_TO_KEEP = 5
        private const val CONNECT_TIMEOUT_MS = 15_000
        private const val READ_TIMEOUT_MS = 25_000
    }

    fun buildAuthorizationRequest(): AuthorizationRequest {
        return AuthorizationRequest.builder()
            .setRequestedScopes(listOf(Scope(DRIVE_APPDATA_SCOPE)))
            .build()
    }

    fun isOnline(): Boolean {
        return try {
            val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return true
            val network = cm.activeNetwork ?: return false
            val caps = cm.getNetworkCapabilities(network) ?: return false
            caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
        } catch (_: Exception) {
            true
        }
    }

    suspend fun uploadBackup(accessToken: String, backupJson: String): DriveOpResult<DriveBackupFile> =
        withContext(Dispatchers.IO) {
            if (!isOnline()) return@withContext DriveOpResult.Failure("OFFLINE", context.getString(R.string.drive_offline))
            val payloadBytes = backupJson.toByteArray(Charsets.UTF_8)
            if (payloadBytes.size.toLong() > MAX_BACKUP_BYTES) {
                return@withContext DriveOpResult.Failure("TOO_LARGE", context.getString(R.string.drive_file_too_large))
            }

            val stamp = DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")
                .withZone(ZoneId.systemDefault())
                .format(Instant.now())
            val fileName = "dompetku_backup_$stamp.json"
            val boundary = "dompetku_boundary_${System.currentTimeMillis()}"

            val metadataJson = JSONObject().apply {
                put("name", fileName)
                put("mimeType", "application/json")
                put("parents", JSONArray().put("appDataFolder"))
            }.toString()

            val multipartBody = buildString {
                append("--$boundary\r\n")
                append("Content-Type: application/json; charset=UTF-8\r\n\r\n")
                append(metadataJson)
                append("\r\n--$boundary\r\n")
                append("Content-Type: application/json; charset=UTF-8\r\n\r\n")
                append(backupJson)
                append("\r\n--$boundary--\r\n")
            }.toByteArray(Charsets.UTF_8)

            try {
                val url = URL("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,size")
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = CONNECT_TIMEOUT_MS
                    readTimeout = READ_TIMEOUT_MS
                    doOutput = true
                    setRequestProperty("Authorization", "Bearer $accessToken")
                    setRequestProperty("Content-Type", "multipart/related; boundary=$boundary")
                    setRequestProperty("Content-Length", multipartBody.size.toString())
                }
                conn.outputStream.use { it.write(multipartBody) }

                val code = conn.responseCode
                val body = readResponseBody(conn, code)
                conn.disconnect()

                if (code !in 200..299) return@withContext mapHttpError(code, body)

                val obj = JSONObject(body)
                val uploaded = DriveBackupFile(
                    id = obj.optString("id"),
                    name = obj.optString("name", fileName),
                    modifiedTime = obj.optString("modifiedTime", Instant.now().toString()),
                    sizeBytes = obj.optLong("size", payloadBytes.size.toLong())
                )

                pruneOldBackups(accessToken)
                DriveOpResult.Success(uploaded)
            } catch (_: UnknownHostException) {
                DriveOpResult.Failure("OFFLINE", context.getString(R.string.drive_offline))
            } catch (_: SocketTimeoutException) {
                DriveOpResult.Failure("TIMEOUT", context.getString(R.string.drive_offline))
            } catch (e: Exception) {
                DriveOpResult.Failure("IO_ERROR", e.message ?: "Error tidak diketahui")
            }
        }

    suspend fun listBackups(accessToken: String): DriveOpResult<List<DriveBackupFile>> =
        withContext(Dispatchers.IO) {
            if (!isOnline()) return@withContext DriveOpResult.Failure("OFFLINE", context.getString(R.string.drive_offline))
            try {
                val url = URL(
                    "https://www.googleapis.com/drive/v3/files" +
                        "?spaces=appDataFolder&fields=files(id,name,modifiedTime,size)&orderBy=modifiedTime%20desc&pageSize=20"
                )
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = CONNECT_TIMEOUT_MS
                    readTimeout = READ_TIMEOUT_MS
                    setRequestProperty("Authorization", "Bearer $accessToken")
                }
                val code = conn.responseCode
                val body = readResponseBody(conn, code)
                conn.disconnect()

                if (code !in 200..299) return@withContext mapHttpError(code, body)

                val filesArr = JSONObject(body).optJSONArray("files") ?: JSONArray()
                val out = mutableListOf<DriveBackupFile>()
                for (i in 0 until filesArr.length()) {
                    val f = filesArr.optJSONObject(i) ?: continue
                    val name = f.optString("name", "")
                    if (name.endsWith(".json")) {
                        out.add(
                            DriveBackupFile(
                                id = f.optString("id"),
                                name = name,
                                modifiedTime = f.optString("modifiedTime", ""),
                                sizeBytes = f.optLong("size", 0L)
                            )
                        )
                    }
                }
                DriveOpResult.Success(out)
            } catch (_: UnknownHostException) {
                DriveOpResult.Failure("OFFLINE", context.getString(R.string.drive_offline))
            } catch (_: SocketTimeoutException) {
                DriveOpResult.Failure("TIMEOUT", context.getString(R.string.drive_offline))
            } catch (e: Exception) {
                DriveOpResult.Failure("IO_ERROR", e.message ?: "Error tidak diketahui")
            }
        }

    suspend fun downloadBackup(accessToken: String, fileId: String): DriveOpResult<String> =
        withContext(Dispatchers.IO) {
            if (!isOnline()) return@withContext DriveOpResult.Failure("OFFLINE", context.getString(R.string.drive_offline))
            try {
                val url = URL("https://www.googleapis.com/drive/v3/files/$fileId?alt=media")
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = CONNECT_TIMEOUT_MS
                    readTimeout = READ_TIMEOUT_MS
                    setRequestProperty("Authorization", "Bearer $accessToken")
                }
                val code = conn.responseCode
                if (code !in 200..299) {
                    val err = readResponseBody(conn, code)
                    conn.disconnect()
                    return@withContext mapHttpError(code, err)
                }

                val len = conn.contentLengthLong
                if (len > MAX_BACKUP_BYTES) {
                    conn.disconnect()
                    return@withContext DriveOpResult.Failure("TOO_LARGE", context.getString(R.string.drive_file_too_large))
                }

                val body = readResponseBody(conn, code)
                conn.disconnect()
                DriveOpResult.Success(body)
            } catch (_: UnknownHostException) {
                DriveOpResult.Failure("OFFLINE", context.getString(R.string.drive_offline))
            } catch (_: SocketTimeoutException) {
                DriveOpResult.Failure("TIMEOUT", context.getString(R.string.drive_offline))
            } catch (e: Exception) {
                DriveOpResult.Failure("IO_ERROR", e.message ?: "Error tidak diketahui")
            }
        }

    private suspend fun pruneOldBackups(accessToken: String) {
        val listRes = listBackups(accessToken)
        if (listRes !is DriveOpResult.Success) return
        for (file in listRes.value.drop(MAX_BACKUPS_TO_KEEP)) {
            try {
                val url = URL("https://www.googleapis.com/drive/v3/files/${file.id}")
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "DELETE"
                    connectTimeout = CONNECT_TIMEOUT_MS
                    readTimeout = READ_TIMEOUT_MS
                    setRequestProperty("Authorization", "Bearer $accessToken")
                }
                conn.responseCode
                conn.disconnect()
            } catch (_: Exception) {
            }
        }
    }

    private fun readResponseBody(conn: HttpURLConnection, code: Int): String {
        val stream = if (code in 200..299) conn.inputStream else conn.errorStream
        if (stream == null) return ""
        return BufferedReader(InputStreamReader(stream, Charsets.UTF_8)).use { it.readText() }
    }

    private fun mapHttpError(code: Int, body: String): DriveOpResult.Failure {
        val lower = body.lowercase()
        return when {
            code == 401 -> DriveOpResult.Failure("TOKEN_EXPIRED", context.getString(R.string.drive_token_expired))
            code == 403 && (lower.contains("quota") || lower.contains("storage")) ->
                DriveOpResult.Failure("QUOTA", context.getString(R.string.drive_quota_exceeded))
            code == 429 -> DriveOpResult.Failure("QUOTA", context.getString(R.string.drive_quota_exceeded))
            code == 403 -> DriveOpResult.Failure("PERMISSION_DENIED", context.getString(R.string.drive_token_expired))
            else -> DriveOpResult.Failure("HTTP_$code", "Google Drive error (HTTP $code)")
        }
    }
}
