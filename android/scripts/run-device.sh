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

# There is only one phone: several acceptance runs at the same time would fight over it. A lock
# queues them (mkdir is atomic; macOS has no flock). The lock records the process ID that holds it;
# if that process is gone, the lock is treated as stale and removed
LOCK_DIR="${TMPDIR:-/tmp}/nacre-android-device.lock"
while ! mkdir "$LOCK_DIR" 2>/dev/null; do
  owner="$(cat "$LOCK_DIR/pid" 2>/dev/null || true)"
  if [ -n "$owner" ] && ! kill -0 "$owner" 2>/dev/null; then
    rm -rf "$LOCK_DIR"
    continue
  fi
  echo "== The phone is in use by another acceptance run (process ${owner:-?}), waiting for it to finish..."
  sleep 10
done
echo $$ > "$LOCK_DIR/pid"
release_lock() { rm -rf "$LOCK_DIR"; }
trap release_lock EXIT

bash "$ROOT/scripts/fetch-v8.sh"
bash "$ROOT/scripts/fetch-ada.sh"

echo "== Bundling the acceptance suite"
( cd "$REPO/acceptance-android" && { [ -d node_modules ] || npm ci --silent; } && npm run --silent build )
BUNDLE="$REPO/acceptance-android/build/main.js"

echo "== Building ($VARIANT)"
( cd "$ROOT" && ./gradlew --quiet ":shell:assemble$VARIANT" "-PnacreMainJs=$BUNDLE" \
    "-PnacreAssets=$REPO/acceptance-android/assets" )
APK="$(ls "$ROOT"/shell/build/outputs/apk/"$(echo "$VARIANT" | tr '[:upper:]' '[:lower:]')"/*.apk | head -1)"

echo "== Installing $(basename "$APK")"
"$ADB" install -r "$APK" >/dev/null

# The network steps need a local test server (acceptance/scripts/test-server.mjs, also used by iOS's
# acceptance tests). It runs on the Mac at 127.0.0.1:47831, and adb reverse forwards the same
# address on the phone to it
PORT=47831
SERVER_PID=""
if ! curl -fsS "http://127.0.0.1:$PORT/ping" >/dev/null 2>&1; then
  echo "== Starting the local test server"
  node "$REPO/acceptance/scripts/test-server.mjs" >/dev/null 2>&1 &
  SERVER_PID=$!
  for _ in $(seq 1 20); do
    curl -fsS "http://127.0.0.1:$PORT/ping" >/dev/null 2>&1 && break
    sleep 0.2
  done
fi
"$ADB" reverse "tcp:$PORT" "tcp:$PORT" >/dev/null
cleanup_server() {
  "$ADB" reverse --remove "tcp:$PORT" >/dev/null 2>&1 || true
  [ -n "$SERVER_PID" ] && kill "$SERVER_PID" 2>/dev/null || true
}

echo "== Launching"
"$ADB" shell am force-stop "$PACKAGE"
"$ADB" logcat -c
"$ADB" shell am start -W -n "$PACKAGE/$ACTIVITY" >/dev/null

LOG_FILE="$(mktemp)"
trap 'rm -f "$LOG_FILE"; cleanup_server; release_lock' EXIT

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
    # Delete the old file before dumping: when the App is busy uiautomator may not get an idle UI
    # and fail to write a new one, and without deleting we would read the previous UI. If not found,
    # dump again after a second, up to 5 times
    local point="" attempt
    for attempt in 1 2 3 4 5; do
      "$ADB" shell rm -f /sdcard/nacre-ui.xml
      "$ADB" shell uiautomator dump /sdcard/nacre-ui.xml >/dev/null 2>&1 || true
      point="$("$ADB" exec-out cat /sdcard/nacre-ui.xml 2>/dev/null | python3 -c '
import sys, re, xml.etree.ElementTree as ET
want = sys.argv[1]
try:
    root = ET.fromstring(sys.stdin.read())
except ET.ParseError:
    sys.exit(0)
for node in root.iter("node"):
    if node.get("text") == want:
        x1, y1, x2, y2 = map(int, re.findall(r"\d+", node.get("bounds")))
        print((x1 + x2) // 2, (y1 + y2) // 2)
        break
' "$text")"
      [ -n "$point" ] && break
      sleep 1
    done
    if [ -z "$point" ]; then
      echo "  (no view showing \"$text\" found on screen, not tapped)"
      continue
    fi
    echo "  tap \"$text\": $point"
    # shellcheck disable=SC2086
    "$ADB" shell input tap $point
  done
}

# JS logs "[acceptance] swipe <dx> <dy> <text on the view>" to request a finger swipe: find the view
# showing that text, and swipe from the center of its visible part to the point offset by (dx, dy)
# pixels, over 300 ms. Each request is swiped only once. The view is found the same way as for taps
# (uiautomator dump; if not found, try again after a second, up to 5 times)
SWIPED=0
swipe_requests() {
  local requests count line dx dy text
  requests="$(grep '^\[acceptance\] swipe ' "$LOG_FILE" | sed 's/^\[acceptance\] swipe //' || true)"
  count="$(printf '%s' "$requests" | grep -c . || true)"
  while [ "$SWIPED" -lt "$count" ]; do
    SWIPED=$((SWIPED + 1))
    line="$(printf '%s\n' "$requests" | sed -n "${SWIPED}p")"
    dx="$(printf '%s' "$line" | awk '{print $1}')"
    dy="$(printf '%s' "$line" | awk '{print $2}')"
    text="$(printf '%s' "$line" | cut -d' ' -f3-)"
    local point="" attempt
    for attempt in 1 2 3 4 5; do
      "$ADB" shell rm -f /sdcard/nacre-ui.xml
      "$ADB" shell uiautomator dump /sdcard/nacre-ui.xml >/dev/null 2>&1 || true
      point="$("$ADB" exec-out cat /sdcard/nacre-ui.xml 2>/dev/null | python3 -c '
import sys, re, xml.etree.ElementTree as ET
want = sys.argv[1]
try:
    root = ET.fromstring(sys.stdin.read())
except ET.ParseError:
    sys.exit(0)
for node in root.iter("node"):
    if node.get("text") == want:
        x1, y1, x2, y2 = map(int, re.findall(r"\d+", node.get("bounds")))
        print((x1 + x2) // 2, (y1 + y2) // 2)
        break
' "$text")"
      [ -n "$point" ] && break
      sleep 1
    done
    if [ -z "$point" ]; then
      echo "  (no view showing \"$text\" found on screen, not swiped)"
      continue
    fi
    local x y
    x="${point% *}"
    y="${point#* }"
    echo "  swipe \"$text\": $x $y → $((x + dx)) $((y + dy))"
    "$ADB" shell input swipe "$x" "$y" "$((x + dx))" "$((y + dy))" 300
  done
}

STATUS="timeout"
for _ in $(seq 1 "$TIMEOUT"); do
  read_log
  tap_requests
  swipe_requests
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
