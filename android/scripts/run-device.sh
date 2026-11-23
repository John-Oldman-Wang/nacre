#!/usr/bin/env bash
# Builds, installs and launches the development host shell on the connected Android device, and
# reads logcat to judge the result.
#
#   bash android/scripts/run-device.sh            # Debug
#   bash android/scripts/run-device.sh --release  # Release
#
# Pass or fail is the exit code: when main.js in the shell finishes it prints every line in EXPECT
# below; if they all appear in logcat in time the exit code is 0, otherwise the missing lines are
# listed and the exit code is 1.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VARIANT="Debug"
[ "${1:-}" = "--release" ] && VARIANT="Release"

PACKAGE="com.test.test"
ACTIVITY="nacre.shell.MainActivity"
TAG="Nacre"
TIMEOUT=20

# What main.js prints, in logcat's "level/tag: message" format
EXPECT=(
  "I/$TAG: JS 跑起来了 object 2"
  "I/$TAG: 严格模式 true"
  "W/$TAG: 警告 1"
  "E/$TAG: 出错 [1,2]"
  "I/$TAG: 结束"
)

: "${ANDROID_HOME:?set ANDROID_HOME first (the location of the Android SDK)}"
ADB="$ANDROID_HOME/platform-tools/adb"

if [ "$("$ADB" devices | awk 'NR>1 && $2=="device"' | wc -l | tr -d ' ')" = 0 ]; then
  echo "no Android device connected (adb devices lists none in the device state)" >&2
  exit 1
fi

bash "$ROOT/scripts/fetch-v8.sh"

echo "== Building ($VARIANT)"
( cd "$ROOT" && ./gradlew --quiet ":shell:assemble$VARIANT" )
APK="$(ls "$ROOT"/shell/build/outputs/apk/"$(echo "$VARIANT" | tr '[:upper:]' '[:lower:]')"/*.apk | head -1)"

echo "== Installing $(basename "$APK")"
"$ADB" install -r "$APK" >/dev/null

echo "== Launching"
"$ADB" shell am force-stop "$PACKAGE"
"$ADB" logcat -c
"$ADB" shell am start -W -n "$PACKAGE/$ACTIVITY" >/dev/null

# Only look at the logs from this launch with this tag. The -v brief format is "I/Nacre  ( pid):
# message"; drop the pid in the middle before comparing
LOG=""
missing=("${EXPECT[@]}")
for _ in $(seq 1 "$TIMEOUT"); do
  LOG="$("$ADB" logcat -d -v brief -s "$TAG:V" | sed -E 's/^([A-Z])\/([^ (]+) *\( *[0-9]+\): /\1\/\2: /')"
  missing=()
  for line in "${EXPECT[@]}"; do
    grep -qxF "$line" <<<"$LOG" || missing+=("$line")
  done
  [ "${#missing[@]}" = 0 ] && break
  sleep 1
done

echo "== logcat ($TAG)"
grep -v '^-----' <<<"$LOG" || true

if [ "${#missing[@]}" != 0 ]; then
  echo
  echo "Acceptance failed ($VARIANT): these lines did not appear within ${TIMEOUT} seconds" >&2
  printf '  %s\n' "${missing[@]}" >&2
  exit 1
fi
echo
echo "Acceptance passed ($VARIANT)"
