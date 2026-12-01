# DompetKu v2.0.0 — Android Personal Finance Tracker

Project Android lengkap (Kotlin + Material 3 + Hybrid Offline WebView) siap dikompilasi ke `.apk` via GitHub Actions.

## Cara Build `.apk` di GitHub Actions
1. Ekstrak `DompetKu-Android-v2.0.0.zip` lalu upload/push seluruh isinya (termasuk `.github/workflows/build-apk.yml`) ke repository GitHub Anda.
   *(Atau cukup upload `DompetKu-Android-v2.0.0.zip` mentah ke tab Code dan simpan workflow `.github/workflows/build-apk.yml`.)*
2. Buka tab **Actions** → workflow **Build DompetKu APK v2.0.0** akan otomatis menjalankan 5 suite unit test (`testDebugUnitTest`) lalu mengompilasi **`DompetKu-v2.0.0.apk`**.
3. Unduh **DompetKu-APK-v2.0.0** di bagian **Artifacts**, ekstrak `.apk`, lalu install di HP Android Anda. Data lama v1.0.0 otomatis dimigrasikan ke skema v2 tanpa hilang.
