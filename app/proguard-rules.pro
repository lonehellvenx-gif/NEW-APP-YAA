# Keep WebView JavascriptInterface bridge methods intact under R8
-keepattributes *Annotation*
-keepclassmembers class com.dompetku.app.MainActivity$AndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep domain, export, and backup classes
-keep class com.dompetku.app.domain.** { *; }
-keep class com.dompetku.app.export.** { *; }
-keep class com.dompetku.app.backup.** { *; }

# Google Play Services Auth / Identity
-keep class com.google.android.gms.auth.api.identity.** { *; }
-dontwarn com.google.android.gms.**
