#!/usr/bin/env bash
# Runs the acceptance tests on a connected Android device: bundles acceptance-android, builds the
# host shell, installs, launches, and judges by reading logcat.
#
#   bash android/scripts/run-device.sh            # Debug
#   bash android/scripts/run-device.sh --release  # Release
#
# Pass or fail is the exit code. Judging is the same as iOS's acceptance tests
# (acceptance/scripts/lib/report.mjs): wait for the end marker `[acceptance] done {…}`; if there is
# no ✗ and failed in the end marker is 0, the exit code is 0. Not seeing the end marker within the
# time limit, the App exiting early, or any ✗ all give 1, with the reason printed at the end.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/.." && pwd)"
VARIANT="Debug"
[ "${1:-}" = "--release" ] && VARIANT="Release"

PACKAGE="com.test.test"
ACTIVITY="nacre.shell.MainActivity"
TAG="Nacre"
TIMEOUT=180

: "${ANDROID_HOME:?set ANDROID_HOME first (the location of the Android SDK)}"
ADB="$ANDROID_HOME/platform-tools/adb"

if [ "$("$ADB" devices | awk 'NR>1 && $2=="device"' | wc -l | tr -d ' ')" = 0 ]; then
  echo "no Android device connected (adb devices lists none in the device state)" >&2
  exit 1
fi

bash "$ROOT/scripts/fetch-v8.sh"
bash "$ROOT/scripts/fetch-ada.sh"

echo "== Bundling the acceptance suite"
( cd "$REPO/acceptance-android" && { [ -d node_modules ] || npm ci --silent; } && npm run --silent build )
BUNDLE="$REPO/acceptance-android/build/main.js"

echo "== Building ($VARIANT)"
( cd "$ROOT" && ./gradlew --quiet ":shell:assemble$VARIANT" "-PnacreMainJs=$BUNDLE" )
APK="$(ls "$ROOT"/shell/build/outputs/apk/"$(echo "$VARIANT" | tr '[:upper:]' '[:lower:]')"/*.apk | head -1)"

echo "== Installing $(basename "$APK")"
"$ADB" install -r "$APK" >/dev/null

echo "== Launching"
"$ADB" shell am force-stop "$PACKAGE"
"$ADB" logcat -c
"$ADB" shell am start -W -n "$PACKAGE/$ACTIVITY" >/dev/null

LOG_FILE="$(mktemp)"
trap 'rm -f "$LOG_FILE"' EXIT

# Only this tag's content, with prefixes like "I/Nacre( pid): " removed; what is left is exactly
# what console printed
read_log() {
  "$ADB" logcat -d -v raw -s "$TAG:V" | grep -v '^---------' > "$LOG_FILE" || true
}

# JS logs "[acceptance] tap <text on the button>" to request a tap: uiautomator finds the view
# showing that text and taps its center. Each request is tapped only once
TAPPED=0
tap_requests() {
  local requests count text
  requests="$(grep '^\[acceptance\] tap ' "$LOG_FILE" | sed 's/^\[acceptance\] tap //' || true)"
  count="$(printf '%s' "$requests" | grep -c . || true)"
  while [ "$TAPPED" -lt "$count" ]; do
    TAPPED=$((TAPPED + 1))
    text="$(printf '%s\n' "$requests" | sed -n "${TAPPED}p")"
    "$ADB" shell uiautomator dump /sdcard/nacre-ui.xml >/dev/null
    local point
    point="$("$ADB" exec-out cat /sdcard/nacre-ui.xml | python3 -c '
import sys, re, xml.etree.ElementTree as ET
want = sys.argv[1]
for node in ET.fromstring(sys.stdin.read()).iter("node"):
    if node.get("text") == want:
        x1, y1, x2, y2 = map(int, re.findall(r"\d+", node.get("bounds")))
        print((x1 + x2) // 2, (y1 + y2) // 2)
        break
' "$text")"
    if [ -z "$point" ]; then
      echo "  (no view showing \"$text\" found on screen, not tapped)"
      continue
    fi
    echo "  tap \"$text\": $point"
    # shellcheck disable=SC2086
    "$ADB" shell input tap $point
  done
}

STATUS="timeout"
for _ in $(seq 1 "$TIMEOUT"); do
  read_log
  tap_requests
  if grep -q '^\[acceptance\] done ' "$LOG_FILE"; then STATUS="done"; break; fi
  if [ -z "$("$ADB" shell pidof "$PACKAGE" | tr -d '\r')" ]; then
    sleep 1; read_log
    grep -q '^\[acceptance\] done ' "$LOG_FILE" && STATUS="done" || STATUS="exited"
    break
  fi
  sleep 1
done

node --input-type=module - "$LOG_FILE" "$STATUS" "$VARIANT" "$REPO" <<'NODE'
import { readFileSync } from 'node:fs';
const [logFile, status, variant, repo] = process.argv.slice(2);
const { parseLog } = await import(repo + '/acceptance/scripts/lib/report.mjs');
const text = readFileSync(logFile, 'utf8');
const parsed = parseLog(text);
const reasons = [];
if (status === 'timeout') reasons.push('no end marker within the time limit');
if (status === 'exited') reasons.push('the app exited early (no end marker)');
if (parsed.failed > 0) reasons.push(`${parsed.failed} assertion(s) failed`);
if (parsed.done && Number(parsed.done.failed) > 0 && parsed.failed === 0) {
  reasons.push(`the end marker records ${parsed.done.failed} failure(s)`);
}
console.log(`== Result (${variant}): ${parsed.passed} passed, ${parsed.failed} failed` +
  (parsed.done ? `, end marker ${JSON.stringify(parsed.done)}` : ''));
for (const f of parsed.failures) console.log('  ✗ ' + f);
for (const u of parsed.unverified) console.log('  ! ' + u);
if (reasons.length > 0) {
  // Without an end marker, print the last lines to show where it stopped
  if (!parsed.done) console.log(text.trim().split('\n').slice(-20).join('\n'));
  console.error(`\nAcceptance failed (${variant}): ` + reasons.join('; '));
  process.exit(1);
}
console.log(`\nAcceptance passed (${variant})`);
NODE
