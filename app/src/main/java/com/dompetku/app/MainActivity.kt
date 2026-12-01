package com.dompetku.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import androidx.webkit.WebViewAssetLoader
import com.dompetku.app.backup.DriveOpResult
import com.dompetku.app.backup.GoogleDriveBackupManager
import com.dompetku.app.domain.BackupSchemaMigrator
import com.dompetku.app.domain.CurrencyFormatter
import com.dompetku.app.domain.DateRangeResolver
import com.dompetku.app.domain.MigrationErrorCode
import com.dompetku.app.domain.MigrationResult
import com.dompetku.app.domain.Timeframe
import com.dompetku.app.domain.TransactionThemeTokens
import com.dompetku.app.export.ExportReportData
import com.dompetku.app.export.ExportTransactionRow
import com.dompetku.app.export.PdfReportGenerator
import com.dompetku.app.export.PeriodSummaryRow
import com.dompetku.app.export.XlsxWriter
import com.dompetku.app.platform.DayRolloverMonitor
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.api.ApiException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var rolloverMonitor: DayRolloverMonitor
    private lateinit var driveManager: GoogleDriveBackupManager
    private val dateRangeResolver = DateRangeResolver()

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var lastBackPressedTime = 0L
    private var webReady = false

    private var pendingLocalBackupJson: String? = null
    private var pendingDriveAction: PendingDriveAction? = null

    private sealed class PendingDriveAction {
        data class Upload(val wrappedBackupJson: String) : PendingDriveAction()
        object RestoreLatest : PendingDriveAction()
    }

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = filePathCallback ?: return@registerForActivityResult
        filePathCallback = null
        val uri = if (result.resultCode == Activity.RESULT_OK) result.data?.data else null
        callback.onReceiveValue(if (uri != null) arrayOf(uri) else null)
    }

    private val notifPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { _ -> }

    private val createLocalBackupLauncher = registerForActivityResult(
        ActivityResultContracts.CreateDocument("application/json")
    ) { uri ->
        val dataToWrite = pendingLocalBackupJson
        pendingLocalBackupJson = null
        if (uri == null || dataToWrite == null) return@registerForActivityResult

        lifecycleScope.launch(Dispatchers.IO) {
            try {
                contentResolver.openOutputStream(uri)?.use { out ->
                    out.write(dataToWrite.toByteArray(Charsets.UTF_8))
                }
                withContext(Dispatchers.Main) {
                    val msg = getString(R.string.backup_local_success)
                    Toast.makeText(this@MainActivity, msg, Toast.LENGTH_LONG).show()
                    emitJsEvent("onLocalBackupDone", JSONObject().apply {
                        put("ok", true)
                        put("timestamp", System.currentTimeMillis())
                        put("message", msg)
                    })
                }
            } catch (e: Exception) {
                withContext(Dispatchers.Main) {
                    Toast.makeText(
                        this@MainActivity,
                        getString(R.string.export_failed, e.message ?: "I/O error"),
                        Toast.LENGTH_LONG
                    ).show()
                }
            }
        }
    }

    private val openLocalBackupLauncher = registerForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri == null) return@registerForActivityResult
        lifecycleScope.launch(Dispatchers.IO) {
            try {
                val rawText = contentResolver.openInputStream(uri)?.bufferedReader(Charsets.UTF_8)?.use {
                    it.readText()
                } ?: throw IllegalStateException("File kosong")
                handleRestoreCandidate(rawText, source = "local")
            } catch (e: Exception) {
                withContext(Dispatchers.Main) {
                    val msg = getString(R.string.restore_failed, e.message ?: "Error membaca file")
                    Toast.makeText(this@MainActivity, msg, Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    private val driveAuthLauncher = registerForActivityResult(
        ActivityResultContracts.StartIntentSenderForResult()
    ) { result ->
        val action = pendingDriveAction
        pendingDriveAction = null
        if (action == null) return@registerForActivityResult

        if (result.resultCode != Activity.RESULT_OK || result.data == null) {
            emitDriveError("CANCELLED", getString(R.string.drive_cancelled))
            return@registerForActivityResult
        }

        try {
            val authResult = Identity.getAuthorizationClient(this).getAuthorizationResultFromIntent(result.data)
            val token = authResult.accessToken
            if (token.isNullOrBlank()) {
                emitDriveError("NO_TOKEN", getString(R.string.drive_auth_failed))
            } else {
                executeDriveAction(token, action)
            }
        } catch (e: ApiException) {
            emitDriveError("API_${e.statusCode}", getString(R.string.drive_auth_failed))
        } catch (e: Exception) {
            emitDriveError("AUTH_ERR", e.message ?: getString(R.string.drive_auth_failed))
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        driveManager = GoogleDriveBackupManager(applicationContext)
        rolloverMonitor = DayRolloverMonitor(applicationContext, lifecycleScope)
        lifecycle.addObserver(rolloverMonitor)

        createNotificationChannel()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }

        webView = WebView(this)
        setContentView(webView)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            cacheMode = WebSettings.LOAD_DEFAULT
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            useWideViewPort = true
            loadWithOverviewMode = true
        }

        webView.overScrollMode = WebView.OVER_SCROLL_NEVER
        webView.addJavascriptInterface(AndroidBridge(this), "AndroidBridge")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                webReady = true
                pushCurrentDateToWeb(rolloverMonitor.refreshNow())
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback
                return try {
                    val intent = fileChooserParams?.createIntent()
                        ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "*/*"
                        }
                    fileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    this@MainActivity.filePathCallback = null
                    false
                }
            }
        }

        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.STARTED) {
                rolloverMonitor.currentDate.collect { today ->
                    if (webReady) pushCurrentDateToWeb(today)
                }
            }
        }

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript(
                    "(function(){ return window.dompetkuHandleBack ? window.dompetkuHandleBack() : false; })()"
                ) { result ->
                    if (result != "true") {
                        val now = System.currentTimeMillis()
                        if (now - lastBackPressedTime < 2000) {
                            finish()
                        } else {
                            lastBackPressedTime = now
                            Toast.makeText(
                                this@MainActivity,
                                getString(R.string.exit_press_again),
                                Toast.LENGTH_SHORT
                            ).show()
                        }
                    }
                }
            }
        })
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (::webView.isInitialized) {
            webView.saveState(outState)
        }
    }

    private fun pushCurrentDateToWeb(today: LocalDate) {
        val payload = JSONObject().apply {
            put("todayIso", today.format(DateTimeFormatter.ISO_LOCAL_DATE))
            put("zoneId", ZoneId.systemDefault().id)
        }
        emitJsEvent("onNativeDateRollover", payload)
    }

    private fun emitJsEvent(fnName: String, payload: JSONObject) {
        val safeArg = JSONObject.quote(payload.toString())
        runOnUiThread {
            if (::webView.isInitialized) {
                webView.evaluateJavascript(
                    "if (window.$fnName) { window.$fnName(JSON.parse($safeArg)); }",
                    null
                )
            }
        }
    }

    private fun emitDriveError(code: String, message: String) {
        runOnUiThread {
            Toast.makeText(this, message, Toast.LENGTH_LONG).show()
            emitJsEvent("onDriveOperationResult", JSONObject().apply {
                put("ok", false)
                put("code", code)
                put("message", message)
            })
        }
    }

    private fun startDriveAuthorization(action: PendingDriveAction) {
        if (!driveManager.isOnline()) {
            emitDriveError("OFFLINE", getString(R.string.drive_offline))
            return
        }
        pendingDriveAction = action
        val authRequest = driveManager.buildAuthorizationRequest()
        Identity.getAuthorizationClient(this)
            .authorize(authRequest)
            .addOnSuccessListener { authResult ->
                if (authResult.hasResolution()) {
                    val sender = authResult.pendingIntent?.intentSender
                    if (sender != null) {
                        try {
                            driveAuthLauncher.launch(IntentSenderRequest.Builder(sender).build())
                        } catch (e: Exception) {
                            pendingDriveAction = null
                            emitDriveError("RESOLUTION_FAIL", e.message ?: getString(R.string.drive_auth_failed))
                        }
                    } else {
                        pendingDriveAction = null
                        emitDriveError("NO_SENDER", getString(R.string.drive_auth_failed))
                    }
                } else {
                    val token = authResult.accessToken
                    val currentAction = pendingDriveAction
                    pendingDriveAction = null
                    if (token.isNullOrBlank() || currentAction == null) {
                        emitDriveError("NO_TOKEN", getString(R.string.drive_auth_failed))
                    } else {
                        executeDriveAction(token, currentAction)
                    }
                }
            }
            .addOnFailureListener { err ->
                pendingDriveAction = null
                val detail = err.localizedMessage ?: ""
                emitDriveError("AUTH_FAIL", getString(R.string.drive_auth_failed) + if (detail.isNotBlank()) " ($detail)" else "")
            }
    }

    private fun executeDriveAction(accessToken: String, action: PendingDriveAction) {
        lifecycleScope.launch(Dispatchers.IO) {
            when (action) {
                is PendingDriveAction.Upload -> {
                    when (val res = driveManager.uploadBackup(accessToken, action.wrappedBackupJson)) {
                        is DriveOpResult.Success -> {
                            withContext(Dispatchers.Main) {
                                val msg = getString(R.string.drive_backup_success)
                                Toast.makeText(this@MainActivity, msg, Toast.LENGTH_LONG).show()
                                emitJsEvent("onDriveOperationResult", JSONObject().apply {
                                    put("ok", true)
                                    put("action", "backup")
                                    put("timestamp", System.currentTimeMillis())
                                    put("file", res.value.toJson())
                                    put("message", msg)
                                })
                            }
                        }
                        is DriveOpResult.Failure -> emitDriveError(res.code, res.userMessage)
                    }
                }

                is PendingDriveAction.RestoreLatest -> {
                    when (val listRes = driveManager.listBackups(accessToken)) {
                        is DriveOpResult.Failure -> emitDriveError(listRes.code, listRes.userMessage)
                        is DriveOpResult.Success -> {
                            val latest = listRes.value.firstOrNull()
                            if (latest == null) {
                                emitDriveError("NOT_FOUND", getString(R.string.drive_no_backup_found))
                                return@launch
                            }
                            when (val dlRes = driveManager.downloadBackup(accessToken, latest.id)) {
                                is DriveOpResult.Failure -> emitDriveError(dlRes.code, dlRes.userMessage)
                                is DriveOpResult.Success -> {
                                    handleRestoreCandidate(dlRes.value, source = "drive", driveFileName = latest.name)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    private suspend fun handleRestoreCandidate(rawJson: String, source: String, driveFileName: String? = null) {
        val migration = BackupSchemaMigrator.validateAndMigrate(rawJson, ZoneId.systemDefault())
        withContext(Dispatchers.Main) {
            when (migration) {
                is MigrationResult.Success -> {
                    emitJsEvent("onBackupRestoreCandidate", JSONObject().apply {
                        put("ok", true)
                        put("source", source)
                        put("fileName", driveFileName ?: "")
                        put("transactionCount", migration.transactionCount)
                        put("sourceSchemaVersion", migration.sourceSchemaVersion)
                        put("exportedAtEpochMs", migration.exportedAtEpochMs ?: 0L)
                        put("migratedPayload", JSONObject(migration.migratedPayloadJson))
                    })
                }
                is MigrationResult.Error -> {
                    val msg = when (migration.code) {
                        MigrationErrorCode.NEWER_SCHEMA ->
                            getString(R.string.backup_newer_schema, migration.detectedVersion ?: 99)
                        MigrationErrorCode.CHECKSUM_MISMATCH, MigrationErrorCode.CORRUPT_JSON ->
                            getString(R.string.backup_corrupt)
                        MigrationErrorCode.MISSING_REQUIRED_FIELDS ->
                            getString(R.string.restore_failed, migration.detail)
                    }
                    Toast.makeText(this@MainActivity, msg, Toast.LENGTH_LONG).show()
                    emitJsEvent("onBackupRestoreCandidate", JSONObject().apply {
                        put("ok", false)
                        put("source", source)
                        put("message", msg)
                    })
                }
            }
        }
    }

    private fun saveAndShareExport(fileName: String, mimeType: String, bytes: ByteArray, isPdf: Boolean) {
        lifecycleScope.launch(Dispatchers.IO) {
            try {
                val cacheDir = File(cacheDir, "exports").apply { if (!exists()) mkdirs() }
                val shareFile = File(cacheDir, fileName)
                FileOutputStream(shareFile).use { it.write(bytes) }

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, fileName)
                        put(MediaStore.Downloads.MIME_TYPE, mimeType)
                        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/DompetKu")
                        put(MediaStore.Downloads.IS_PENDING, 1)
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    if (uri != null) {
                        contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                        values.clear()
                        values.put(MediaStore.Downloads.IS_PENDING, 0)
                        contentResolver.update(uri, values, null, null)
                    }
                } else {
                    val hasLegacyPerm = ContextCompat.checkSelfPermission(
                        this@MainActivity,
                        Manifest.permission.WRITE_EXTERNAL_STORAGE
                    ) == PackageManager.PERMISSION_GRANTED
                    val targetDir = if (hasLegacyPerm) {
                        @Suppress("DEPRECATION")
                        File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "DompetKu")
                    } else {
                        File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "DompetKu")
                    }
                    if (!targetDir.exists()) targetDir.mkdirs()
                    FileOutputStream(File(targetDir, fileName)).use { it.write(bytes) }
                }

                val shareUri = FileProvider.getUriForFile(
                    this@MainActivity,
                    "${packageName}.fileprovider",
                    shareFile
                )

                withContext(Dispatchers.Main) {
                    val msg = if (isPdf) {
                        getString(R.string.export_pdf_success, fileName)
                    } else {
                        getString(R.string.export_xlsx_success, fileName)
                    }
                    Toast.makeText(this@MainActivity, msg, Toast.LENGTH_LONG).show()
                    emitJsEvent("onExportDone", JSONObject().apply {
                        put("ok", true)
                        put("fileName", fileName)
                        put("message", msg)
                    })

                    val shareIntent = Intent(Intent.ACTION_SEND).apply {
                        type = mimeType
                        putExtra(Intent.EXTRA_STREAM, shareUri)
                        putExtra(Intent.EXTRA_SUBJECT, fileName)
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    val viewIntent = Intent(Intent.ACTION_VIEW).apply {
                        setDataAndType(shareUri, mimeType)
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    val chooser = Intent.createChooser(shareIntent, getString(R.string.share_report_title)).apply {
                        putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(viewIntent))
                    }
                    startActivity(chooser)
                }
            } catch (e: Exception) {
                withContext(Dispatchers.Main) {
                    val msg = getString(R.string.export_failed, e.message ?: "Error tidak diketahui")
                    Toast.makeText(this@MainActivity, msg, Toast.LENGTH_LONG).show()
                    emitJsEvent("onExportDone", JSONObject().apply {
                        put("ok", false)
                        put("message", msg)
                    })
                }
            }
        }
    }

    private fun parseExportReportData(reportJson: String): ExportReportData {
        val obj = JSONObject(reportJson)
        val summaryArr = obj.optJSONArray("periodSummaries") ?: JSONArray()
        val summaries = mutableListOf<PeriodSummaryRow>()
        for (i in 0 until summaryArr.length()) {
            val s = summaryArr.optJSONObject(i) ?: continue
            summaries.add(
                PeriodSummaryRow(
                    periodLabel = s.optString("periodLabel"),
                    income = s.optLong("income", 0L),
                    expense = s.optLong("expense", 0L),
                    netBalance = s.optLong("netBalance", 0L)
                )
            )
        }
        val txArr = obj.optJSONArray("transactions") ?: JSONArray()
        val txs = mutableListOf<ExportTransactionRow>()
        for (i in 0 until txArr.length()) {
            val t = txArr.optJSONObject(i) ?: continue
            txs.add(
                ExportTransactionRow(
                    dateIso = t.optString("dateIso"),
                    timeHm = t.optString("timeHm"),
                    typeLabel = t.optString("typeLabel"),
                    rawType = t.optString("rawType"),
                    categoryName = t.optString("categoryName"),
                    subcategoryName = t.optString("subcategoryName"),
                    pocketName = t.optString("pocketName"),
                    toPocketName = t.optString("toPocketName"),
                    amount = t.optLong("amount", 0L),
                    note = t.optString("note"),
                    tags = t.optString("tags")
                )
            )
        }
        return ExportReportData(
            reportTitle = obj.optString("reportTitle", getString(R.string.pdf_report_title)),
            periodLabel = obj.optString("periodLabel", ""),
            exportedAtLabel = obj.optString(
                "exportedAtLabel",
                DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").withZone(ZoneId.systemDefault()).format(Instant.now())
            ),
            totalIncome = obj.optLong("totalIncome", 0L),
            totalExpense = obj.optLong("totalExpense", 0L),
            netCashFlow = obj.optLong("netCashFlow", 0L),
            totalBalance = obj.optLong("totalBalance", 0L),
            totalTransfers = obj.optLong("totalTransfers", 0L),
            totalInvestmentIn = obj.optLong("totalInvestmentIn", 0L),
            totalInvestmentOut = obj.optLong("totalInvestmentOut", 0L),
            periodSummaries = summaries,
            transactions = txs
        )
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                "dompetku_alerts",
                getString(R.string.notif_channel_name),
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = getString(R.string.notif_channel_desc)
            }
            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.createNotificationChannel(channel)
        }
    }

    inner class AndroidBridge(private val context: Context) {

        @JavascriptInterface
        fun getBootstrapConfigJson(): String {
            val strings = JSONObject().apply {
                put("app_name", getString(R.string.app_name))
                put("nav_home", getString(R.string.nav_home))
                put("nav_transactions", getString(R.string.nav_transactions))
                put("nav_charts", getString(R.string.nav_charts))
                put("nav_pockets", getString(R.string.nav_pockets))
                put("nav_settings", getString(R.string.nav_settings))
                put("tf_daily", getString(R.string.tf_daily))
                put("tf_weekly", getString(R.string.tf_weekly))
                put("tf_monthly", getString(R.string.tf_monthly))
                put("tf_three_months", getString(R.string.tf_three_months))
                put("tf_yearly", getString(R.string.tf_yearly))
                put("tf_custom", getString(R.string.tf_custom))
                put("btn_today", getString(R.string.btn_today))
                put("tx_type_expense", getString(R.string.tx_type_expense))
                put("tx_type_income", getString(R.string.tx_type_income))
                put("tx_type_transfer", getString(R.string.tx_type_transfer))
                put("tx_type_adjustment", getString(R.string.tx_type_adjustment))
                put("tx_type_investment", getString(R.string.tx_type_investment))
                put("form_title_add", getString(R.string.form_title_add))
                put("form_title_edit", getString(R.string.form_title_edit))
                put("btn_save_tx", getString(R.string.btn_save_tx))
                put("err_amount_required", getString(R.string.err_amount_required))
                put("err_adjustment_zero", getString(R.string.err_adjustment_zero))
                put("err_category_required", getString(R.string.err_category_required))
                put("err_same_pocket", getString(R.string.err_same_pocket))
                put("toast_tx_saved", getString(R.string.toast_tx_saved))
                put("toast_tx_deleted", getString(R.string.toast_tx_deleted))
                put("placeholder_no_subcategory", getString(R.string.placeholder_no_subcategory))
            }
            val today = rolloverMonitor.refreshNow()
            return JSONObject().apply {
                put("todayIso", today.format(DateTimeFormatter.ISO_LOCAL_DATE))
                put("zoneId", ZoneId.systemDefault().id)
                put("schemaVersion", BackupSchemaMigrator.CURRENT_SCHEMA_VERSION)
                put("appVersion", "2.0.0")
                put("themeTokens", TransactionThemeTokens.allPalettesJson())
                put("strings", strings)
            }.toString()
        }

        @JavascriptInterface
        fun resolveDateRangeJson(timeframeKey: String, stepOffset: Int): String {
            val tf = Timeframe.fromWireKey(timeframeKey)
            val today = rolloverMonitor.refreshNow()
            val cur = dateRangeResolver.resolve(tf, stepOffset, today)
            val prev = dateRangeResolver.resolvePrevious(cur, today)
            return JSONObject().apply {
                put("current", cur.toJson())
                put("previous", prev.toJson())
            }.toString()
        }

        @JavascriptInterface
        fun formatIdr(amount: Long, showPlus: Boolean): String {
            return CurrencyFormatter.formatIdr(amount, showPlus)
        }

        @JavascriptInterface
        fun migrateStateJson(rawStateJson: String): String {
            return when (val res = BackupSchemaMigrator.validateAndMigrate(rawStateJson, ZoneId.systemDefault())) {
                is MigrationResult.Success -> res.migratedPayloadJson
                is MigrationResult.Error -> rawStateJson
            }
        }

        @JavascriptInterface
        fun exportXlsxReport(reportJson: String, fileName: String) {
            lifecycleScope.launch(Dispatchers.IO) {
                try {
                    val data = parseExportReportData(reportJson)
                    val bytes = XlsxWriter.generateBytes(data)
                    val safeName = if (fileName.endsWith(".xlsx")) fileName else "$fileName.xlsx"
                    saveAndShareExport(
                        fileName = safeName,
                        mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                        bytes = bytes,
                        isPdf = false
                    )
                } catch (e: Exception) {
                    withContext(Dispatchers.Main) {
                        Toast.makeText(
                            context,
                            getString(R.string.export_failed, e.message ?: "XLSX error"),
                            Toast.LENGTH_LONG
                        ).show()
                    }
                }
            }
        }

        @JavascriptInterface
        fun exportPdfReport(reportJson: String, fileName: String) {
            lifecycleScope.launch(Dispatchers.IO) {
                try {
                    val data = parseExportReportData(reportJson)
                    val bytes = PdfReportGenerator.generateBytes(this@MainActivity, data)
                    val safeName = if (fileName.endsWith(".pdf")) fileName else "$fileName.pdf"
                    saveAndShareExport(
                        fileName = safeName,
                        mimeType = "application/pdf",
                        bytes = bytes,
                        isPdf = true
                    )
                } catch (e: Exception) {
                    withContext(Dispatchers.Main) {
                        Toast.makeText(
                            context,
                            getString(R.string.export_failed, e.message ?: "PDF error"),
                            Toast.LENGTH_LONG
                        ).show()
                    }
                }
            }
        }

        @JavascriptInterface
        fun startLocalBackupSaf(payloadJson: String, suggestedName: String) {
            lifecycleScope.launch(Dispatchers.IO) {
                val wrapped = BackupSchemaMigrator.wrapWithEnvelope(payloadJson, appVersion = "2.0.0")
                withContext(Dispatchers.Main) {
                    pendingLocalBackupJson = wrapped
                    createLocalBackupLauncher.launch(suggestedName)
                }
            }
        }

        @JavascriptInterface
        fun startLocalRestoreSaf() {
            runOnUiThread {
                openLocalBackupLauncher.launch(arrayOf("application/json", "text/plain", "*/*"))
            }
        }

        @JavascriptInterface
        fun startDriveBackup(payloadJson: String) {
            lifecycleScope.launch(Dispatchers.IO) {
                val wrapped = BackupSchemaMigrator.wrapWithEnvelope(payloadJson, appVersion = "2.0.0")
                withContext(Dispatchers.Main) {
                    startDriveAuthorization(PendingDriveAction.Upload(wrapped))
                }
            }
        }

        @JavascriptInterface
        fun startDriveRestore() {
            runOnUiThread {
                startDriveAuthorization(PendingDriveAction.RestoreLatest)
            }
        }

        @JavascriptInterface
        fun saveFile(fileName: String, mimeType: String, base64Data: String): Boolean {
            return try {
                val bytes = Base64.decode(base64Data, Base64.DEFAULT)
                saveAndShareExport(fileName, mimeType, bytes, isPdf = mimeType == "application/pdf")
                true
            } catch (e: Exception) {
                runOnUiThread {
                    Toast.makeText(context, getString(R.string.export_failed, e.message ?: ""), Toast.LENGTH_LONG).show()
                }
                false
            }
        }

        @JavascriptInterface
        fun showNotification(title: String, message: String) {
            try {
                val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                val notif = NotificationCompat.Builder(context, "dompetku_alerts")
                    .setSmallIcon(android.R.drawable.ic_dialog_info)
                    .setContentTitle(title)
                    .setContentText(message)
                    .setStyle(NotificationCompat.BigTextStyle().bigText(message))
                    .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                    .setAutoCancel(true)
                    .build()
                nm.notify((System.currentTimeMillis() % 10000).toInt(), notif)
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun setStatusBarDark(isDark: Boolean) {
            runOnUiThread {
                val bgColor = if (isDark) Color.parseColor("#0F1512") else Color.parseColor("#F6FBF8")
                window.statusBarColor = bgColor
                window.navigationBarColor = bgColor
                val controller = WindowInsetsControllerCompat(window, window.decorView)
                controller.isAppearanceLightStatusBars = !isDark
                controller.isAppearanceLightNavigationBars = !isDark
            }
        }

        @JavascriptInterface
        fun showToast(message: String) {
            runOnUiThread {
                Toast.makeText(context, message, Toast.LENGTH_SHORT).show()
            }
        }
    }
}
