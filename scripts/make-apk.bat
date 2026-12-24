@echo off
REM ============================================================
REM  سكينة — بناء APK مجانًا عبر Bubblewrap (PWA → TWA) — ويندوز
REM  المتطلبات: Node.js 18+ · JDK17 · Android Studio (Android SDK)
REM  التحقق: npx @bubblewrap/cli doctor
REM ============================================================
setlocal
cd /d "%~dp0.."

set MANIFEST_URL=https://bgdjb.github.io/SAKINAH-/manifest.webmanifest

echo ▸ فحص الأدوات...
where node >nul 2>nul || (echo ✗ Node.js مفقود - ثبّته من nodejs.org & pause & exit /b 1)
where java >nul 2>nul || (echo ✗ JDK17 مفقود - نفّذ: winget install Microsoft.OpenJDK.17 & pause & exit /b 1)

if not exist bubblewrap.json (
  echo ▸ إنشاء إعدادات Bubblewrap من الـmanifest — أجب عن الأسئلة مرة واحدة...
  call npx -y @bubblewrap/cli init --manifest %MANIFEST_URL%
)

echo ▸ فحص Android SDK...
call npx -y @bubblewrap/cli doctor

echo ▸ بناء APK...
call npx -y @bubblewrap/cli build

if exist app-release-signed.apk (
  echo.
  echo ✓ تم بناء التطبيق: app-release-signed.apk
  echo   ارفعه على GitHub Releases أو أرسله مباشرة، وعند الإصدارات القادمة:
  echo   npx @bubblewrap/cli update ^&^& npx @bubblewrap/cli build
) else (
  echo ✗ لم يُنشأ الملف — راجع رسائل الأخطاء أعلاه.
)
pause
