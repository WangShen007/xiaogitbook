#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Set ANDROID_HOME to an Android SDK with platform 35 and build tools}"
BT=${BT:-$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)}
JAR=${ANDROID_JAR:-$ANDROID_HOME/platforms/android-35/android.jar}
mkdir -p build/{classes,dex} dist
if command -v javac >/dev/null; then
  javac -encoding UTF-8 -source 8 -target 8 -classpath "$JAR" -d build/classes src/studio/gitnote/paper/*.java
else
  java -jar "${ECJ_JAR:?Set ECJ_JAR or install JDK javac}" -1.8 -proc:none -encoding UTF-8 -classpath "$JAR" -d build/classes src/studio/gitnote/paper/*.java
fi
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/base.apk --manifest AndroidManifest.xml -I "$JAR" -A assets build/res.zip
"$BT/d8" --min-api 26 --release --lib "$JAR" --output build/dex build/classes/studio/gitnote/paper/*.class
python3 - <<'PY'
import zipfile
with zipfile.ZipFile('build/base.apk','a',compression=zipfile.ZIP_DEFLATED) as z:z.write('build/dex/classes.dex','classes.dex')
PY
"$BT/zipalign" -f -p 4 build/base.apk build/aligned.apk
: "${KEYSTORE:=build/install.jks}"
if [ ! -f "$KEYSTORE" ]; then
  export SIGN_PASS="${SIGN_PASS:-$(python3 -c 'import secrets; print(secrets.token_hex(24))')}"
  keytool -genkeypair -noprompt -alias gitnote -keyalg RSA -keysize 3072 -validity 7300 -keystore "$KEYSTORE" -storepass:env SIGN_PASS -keypass:env SIGN_PASS -dname "CN=GitNote Paper Android, OU=Mobile"
  if [ "$KEYSTORE" = "build/install.jks" ]; then (umask 077; printf '%s' "$SIGN_PASS" > build/.sign-pass); fi
elif [ -z "${SIGN_PASS:-}" ]; then export SIGN_PASS="$(cat build/.sign-pass)"; else export SIGN_PASS; fi
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass env:SIGN_PASS --key-pass env:SIGN_PASS --v4-signing-enabled false --out 'dist/小Git书-B-纸页版.apk' build/aligned.apk
"$BT/apksigner" verify --verbose 'dist/小Git书-B-纸页版.apk'
sha256sum 'dist/小Git书-B-纸页版.apk'
