#!/usr/bin/env bash
# ============================================================
# سكينة — بناء نسخة APK مجانًا عبر Bubblewrap (PWA → TWA)
# يعمل على جهازك (ويندوز/ماك/لينكس) — لا يحتاج أي رسوم.
# المتطلبات: Node.js 18+ · JDK17 · Android SDK
# التحقق منها: npx @bubblewrap/cli doctor
# ============================================================
set -e
cd "$(dirname "$0")/.."

MANIFEST_URL="https://bgdjb.github.io/SAKINAH-/manifest.webmanifest"

echo "▸ فحص الأدوات..."
if ! command -v node >/dev/null; then echo "✗ Node.js مفقود — ثبّته من nodejs.org"; exit 1; fi
if ! command -v java >/dev/null; then
  echo "✗ Java (JDK17) مفقود."
  echo "   ويندوز: winget install Microsoft.OpenJDK.17"
  echo "   ماك:    brew install openjdk@17"
  echo "   لينكس:  sudo apt install openjdk-17-jdk"
  exit 1
fi

#1) إنشاء إعدادات المشروع (مرة واحدة) — الأسئلة معروضة بمعرّفات من الـmanifest
if [ ! -f bubblewrap.json ]; then
  echo "▸ إنشاء إعدادات Bubblewrap من الـmanifest (أجب عن الأسئلة مرة واحدة)..."
  npx -y @bubblewrap/cli init --manifest "$MANIFEST_URL"
fi

#2) التحقق من جاهزية Android SDK
npx -y @bubblewrap/cli doctor || true

#3) بناء التطبيق وتوقيعه
echo "▸ بناء APK..."
npx -y @bubblewrap/cli build

APK="app-release-signed.apk"
if [ -f "$APK" ]; then
  echo ""
  echo "✓ تم بناء التطبيق: $APK  ($(du -h "$APK" | cut -f1))"
  echo "  - ثبّته على هاتفك بالنقل المباشر، أو"
  echo "  - ارفعه على GitHub Releases (مجاني) أو قناة تيليجرام، أو"
  echo "  - أرسله للمراجعة على Google Play ($25 مرة واحدة) لاحقًا."
else
  echo "✗ لم يُنشأ الملف — راجع رسائل الأخطاء أعلاه."
  exit 1
fi
