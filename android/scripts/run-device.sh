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
# Maximum seconds to wait for the end marker. With the two web page steps added the whole suite
# takes about three minutes; this leaves headroom
TIMEOUT=300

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

echo "== Building (${VARIANT})"
( cd "$ROOT" && ./gradlew --quiet ":shell:assemble$VARIANT" "-PnacreMainJs=$BUNDLE" \
    "-PnacreAssets=$REPO/acceptance-android/assets" )
APK="$(ls "$ROOT"/shell/build/outputs/apk/"$(echo "$VARIANT" | tr '[:upper:]' '[:lower:]')"/*.apk | head -1)"

echo "== Installing $(basename "$APK")"
"$ADB" install -r "$APK" >/dev/null

# The network steps need a local test server (acceptance/scripts/test-server.mjs, also used by iOS's
# acceptance tests). It runs on the Mac at 127.0.0.1:47831, and adb reverse forwards the same
# address on the phone to it. The step that closes and reopens the activity also needs it to take a
# Java heap dump on the phone (/heap), so pass it adb's location
PORT=47831
SERVER_PID=""
if ! curl -fsS "http://127.0.0.1:$PORT/ping" >/dev/null 2>&1; then
  echo "== Starting the local test server"
  NACRE_ADB="$ADB" node "$REPO/acceptance/scripts/test-server.mjs" >/dev/null 2>&1 &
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
# Store the log in a file continuously from the start instead of reading it with logcat -d each
# time: the phone's log buffer is only a few hundred KB, and closing and reopening the activity
# produces lots of system logs that push out earlier content (the requests below are recognized by
# count, and missing ones would not be tapped). Only this tag's content is kept, with prefixes like
# "I/Nacre( pid): " removed; what is left is exactly what console printed
LOG_RAW="$(mktemp)"
"$ADB" logcat -v raw -s "$TAG:V" > "$LOG_RAW" 2>/dev/null &
LOGCAT_PID=$!
"$ADB" shell am start -W -n "$PACKAGE/$ACTIVITY" >/dev/null

LOG_FILE="$(mktemp)"
stop_log() { kill "$LOGCAT_PID" 2>/dev/null || true; wait "$LOGCAT_PID" 2>/dev/null || true; rm -f "$LOG_RAW" "$LOG_FILE"; }
trap 'stop_log; cleanup_server; release_lock' EXIT

read_log() {
  grep -v '^---------' "$LOG_RAW" > "$LOG_FILE" || true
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
      echo "  (no view showing \"${text}\" found on screen, not tapped)"
      continue
    fi
    echo "  tap \"${text}\": $point"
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
      echo "  (no view showing \"${text}\" found on screen, not swiped)"
      continue
    fi
    local x y
    x="${point% *}"
    y="${point#* }"
    echo "  swipe \"${text}\": $x $y → $((x + dx)) $((y + dy))"
    "$ADB" shell input swipe "$x" "$y" "$((x + dx))" "$((y + dy))" 300
  done
}

# Finds the view showing this text and prints the coordinates of its center as "x y"; prints an
# empty string if not found. Same method as for taps
find_view() {
  local text="$1" point="" attempt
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
  printf '%s' "$point"
}

# The gestures the touch group needs, all starting from the center of the view showing the text,
# each request done only once:
#   [acceptance] longpress <text>          press and hold for 1 second
#   [acceptance] doubletap <text>          tap twice in a row
#   [acceptance] quickscale dy <text>      tap once, then on the second press hold and drag down dy
#                                          pixels before releasing (one-finger quick scale)
#   [acceptance] drag dx dy <text>         press and hold for 1 second, then move (dx, dy) pixels in
#                                          8 steps, pause half a second, release (long-press drag in
#                                          a list)
PRESSED=0
press_requests() {
  local requests count line verb rest text point x y dx=0 dy=0 steps i
  requests="$(grep -E '^\[acceptance\] (longpress|doubletap|quickscale|drag) ' "$LOG_FILE" | sed 's/^\[acceptance\] //' || true)"
  count="$(printf '%s' "$requests" | grep -c . || true)"
  while [ "$PRESSED" -lt "$count" ]; do
    PRESSED=$((PRESSED + 1))
    line="$(printf '%s\n' "$requests" | sed -n "${PRESSED}p")"
    verb="${line%% *}"
    rest="${line#* }"
    if [ "$verb" = "quickscale" ]; then
      dy="${rest%% *}"
      text="${rest#* }"
    elif [ "$verb" = "drag" ]; then
      dx="${rest%% *}"
      rest="${rest#* }"
      dy="${rest%% *}"
      text="${rest#* }"
    else
      text="$rest"
    fi
    point="$(find_view "$text")"
    if [ -z "$point" ]; then
      echo "  (no view showing \"${text}\" found on screen, ${verb} not done)"
      continue
    fi
    x="${point% *}"
    y="${point#* }"
    case "$verb" in
      longpress)
        echo "  long press \"${text}\": $x $y"
        "$ADB" shell input swipe "$x" "$y" "$x" "$y" 1000 ;;
      doubletap)
        # Both taps go in the same adb shell with an 80 ms pause between them: for a double tap the
        # system requires the second press to come 40-300 ms after the first release, and two
        # separate input commands are normally only about 50 ms apart, sometimes under 40 (measured,
        # Pixel 6, Android 17)
        echo "  double tap \"${text}\": $x $y"
        "$ADB" shell "input tap $x $y; sleep 0.08; input tap $x $y" ;;
      quickscale)
        # As with the double tap, the second press must come within the double-tap timeout. The
        # second one uses input swipe: with presses and moves injected as individual input
        # motionevent commands, the detector does not recognize a quick scale (measured, Pixel 6,
        # Android 17)
        echo "  quick scale \"${text}\": $x $y, drag down $dy"
        "$ADB" shell "input tap $x $y; sleep 0.08; input swipe $x $y $x $((y + dy)) 400" ;;
      drag)
        # Individual input motionevent commands in the same adb shell: press and hold first to wait
        # for the long press, then move step by step. input swipe starts moving as soon as it
        # presses, so no long press is recognized
        echo "  long press \"${text}\" and drag ${dx} ${dy}: $x $y"
        steps="input motionevent DOWN $x $y; sleep 1"
        for i in 1 2 3 4 5 6 7 8; do
          steps="${steps}; input motionevent MOVE $((x + dx * i / 8)) $((y + dy * i / 8))"
        done
        "$ADB" shell "${steps}; sleep 0.5; input motionevent UP $((x + dx)) $((y + dy))" ;;
    esac
  done
}
# JS logs "[acceptance] <command> <arguments>" to request something the App cannot do by itself;
# each is done once, in the order printed:
#   key <key name>          presses a key (input keyevent KEYCODE_<key name>): back, enter, del...
#   type <text>             types into the focused text field (input text); only letters, digits and
#                           symbols common in URLs are accepted
#   backswipe commit|cancel  swipes in from the left edge: release after swiping across, or swipe
#                            back to the edge and then release
#   relaunch                brings the App back to the foreground with am start
#   open <url>              opens the App with a URL (ACTION_VIEW)
#   trim-memory <level>     sends one memory warning (level names as in am send-trim-memory)
#   night yes|no            switches dark mode. Changes the phone's settings; restored when the
#                           script exits
#   density <dpi>|restore   changes the display density (wm density); restore changes it back.
#                           Changes the phone's settings; restored when the script exits
#   fontscale <factor>|restore  changes the system font size (font_scale in settings); restore
#                               changes it back. Changes the phone's settings; restored when the
#                               script exits
#   animscale <factor>|restore  changes the animation duration scale (animator_duration_scale in
#                               settings); restore changes it back. Changes the phone's settings;
#                               restored when the script exits
#   talkback on|off         turns the screen reader (TalkBack) on or off: on enables it as the only
#                           accessibility service, off restores the previous state. Changes the
#                           phone's settings; restored when the script exits
ACTED=0
NIGHT_BEFORE=""
restore_night() {
  [ -n "$NIGHT_BEFORE" ] && "$ADB" shell cmd uimode night "$NIGHT_BEFORE" >/dev/null 2>&1 || true
}
# The original display density: the override value if one is set on the phone, reset if none
DENSITY_BEFORE=""
restore_density() {
  [ -z "$DENSITY_BEFORE" ] && return 0
  if [ "$DENSITY_BEFORE" = "reset" ]; then
    "$ADB" shell wm density reset >/dev/null 2>&1 || true
  else
    "$ADB" shell wm density "$DENSITY_BEFORE" >/dev/null 2>&1 || true
  fi
}
# The original system font size: the value in settings if there is one, null if never set (the entry
# is deleted when restoring)
FONTSCALE_BEFORE=""
restore_fontscale() {
  [ -z "$FONTSCALE_BEFORE" ] && return 0
  if [ "$FONTSCALE_BEFORE" = "null" ]; then
    "$ADB" shell settings delete system font_scale >/dev/null 2>&1 || true
  else
    "$ADB" shell settings put system font_scale "$FONTSCALE_BEFORE" >/dev/null 2>&1 || true
  fi
}
# The original animation duration scale: the value in settings if there is one, null if never set
# (the entry is deleted when restoring)
ANIMSCALE_BEFORE=""
restore_animscale() {
  [ -z "$ANIMSCALE_BEFORE" ] && return 0
  if [ "$ANIMSCALE_BEFORE" = "null" ]; then
    "$ADB" shell settings delete global animator_duration_scale >/dev/null 2>&1 || true
  else
    "$ADB" shell settings put global animator_duration_scale "$ANIMSCALE_BEFORE" >/dev/null 2>&1 || true
  fi
}
# The accessibility services and master switch before turning on the screen reader: the value in
# settings if there is one, null if never set (the entry is deleted when restoring). While the
# screen reader is on, touching the screen becomes "explore by touch", so it must be turned off
# however the script exits
TALKBACK_SERVICE="com.google.android.marvin.talkback/com.google.android.marvin.talkback.TalkBackService"
A11Y_SERVICES_BEFORE=""
A11Y_ENABLED_BEFORE=""
restore_talkback() {
  [ -z "$A11Y_SERVICES_BEFORE" ] && return 0
  # After turning it off, stop its process: the first time the screen reader is turned on it pops up
  # its tutorial activity (TrainingActivity) after a few seconds, covering the App, and later steps
  # that press the back key or check the activity lifecycle get confused (measured, TalkBack 17)
  if [ "$A11Y_SERVICES_BEFORE" = "null" ]; then
    "$ADB" shell settings delete secure enabled_accessibility_services >/dev/null 2>&1 || true
  else
    "$ADB" shell settings put secure enabled_accessibility_services "$A11Y_SERVICES_BEFORE" >/dev/null 2>&1 || true
  fi
  if [ "$A11Y_ENABLED_BEFORE" = "null" ]; then
    "$ADB" shell settings delete secure accessibility_enabled >/dev/null 2>&1 || true
  else
    "$ADB" shell settings put secure accessibility_enabled "$A11Y_ENABLED_BEFORE" >/dev/null 2>&1 || true
  fi
  "$ADB" shell am force-stop com.google.android.marvin.talkback >/dev/null 2>&1 || true
}
# Swipes in from the left edge. Each input takes a few hundred milliseconds, so the swipe is slow,
# but the system still recognizes it
back_swipe() {
  local size w h y
  size="$("$ADB" shell wm size | tr -d '\r' | awk -F': ' '/size/ { s = $2 } END { print s }')"
  w="${size%x*}"; h="${size#*x}"; y=$((h / 2))
  local steps="input motionevent DOWN 2 $y; input motionevent MOVE $((w / 10)) $y;"
  steps="$steps input motionevent MOVE $((w / 4)) $y; input motionevent MOVE $((w / 2)) $y;"
  if [ "$1" = "cancel" ]; then
    # The system only treats it as "cancel" when it slides back to the edge slowly, step by step,
    # and pauses at the edge before releasing; jumping back to the edge in one go and releasing is
    # still taken as back (measured, Pixel 6, Android 17)
    local x
    for x in $((w * 2 / 5)) $((w * 3 / 10)) $((w / 5)) $((w / 10)) $((w / 36)) 5 2 2; do
      steps="$steps input motionevent MOVE $x $y;"
    done
    steps="$steps input motionevent UP 2 $y"
  else
    steps="$steps input motionevent MOVE $((w * 2 / 3)) $y; input motionevent UP $((w * 2 / 3)) $y"
  fi
  "$ADB" shell "$steps"
}
action_requests() {
  local requests count line cmd arg
  requests="$(grep -E '^\[acceptance\] (key|type|backswipe|relaunch|open|trim-memory|night|density|fontscale|animscale|talkback)( |$)' "$LOG_FILE" |
              sed 's/^\[acceptance\] //' || true)"
  count="$(printf '%s' "$requests" | grep -c . || true)"
  while [ "$ACTED" -lt "$count" ]; do
    ACTED=$((ACTED + 1))
    line="$(printf '%s\n' "$requests" | sed -n "${ACTED}p")"
    cmd="${line%% *}"
    arg=""
    [ "$cmd" != "$line" ] && arg="${line#* }"
    # The argument is spliced into a shell command on the phone, so only characters common in URLs
    # are allowed
    if [ -n "$arg" ] && ! printf '%s\n' "$arg" | grep -Eq '^[A-Za-z0-9:/?&=._%-]+$'; then
      echo "  (\"${line}\" has unrecognized characters in its argument, not done)"
      continue
    fi
    # If a command on the phone fails (for example the system does not allow sending this level of
    # memory warning), it is only printed and does not make the whole script exit: JS will not get
    # the event, and that assertion will fail
    case "$cmd" in
      key) "$ADB" shell input keyevent "KEYCODE_$(printf '%s' "$arg" | tr '[:lower:]' '[:upper:]')" ;;
      # Types into the focused text field: one key event per character, going through the text
      # field's key handling (not through the input method)
      type) "$ADB" shell input text "$arg" ;;
      backswipe) back_swipe "$arg" ;;
      relaunch) "$ADB" shell am start -n "$PACKAGE/$ACTIVITY" >/dev/null ;;
      open) "$ADB" shell "am start -n $PACKAGE/$ACTIVITY -a android.intent.action.VIEW -d '$arg'" >/dev/null ;;
      trim-memory) "$ADB" shell am send-trim-memory "$PACKAGE" "$arg" ;;
      night)
        if [ -z "$NIGHT_BEFORE" ]; then
          NIGHT_BEFORE="$("$ADB" shell cmd uimode night | tr -d '\r' | awk -F': ' '{ print $2 }')"
        fi
        "$ADB" shell cmd uimode night "$arg" >/dev/null ;;
      density)
        if [ -z "$DENSITY_BEFORE" ]; then
          DENSITY_BEFORE="$("$ADB" shell wm density | tr -d '\r' | awk -F': ' '/Override density/ { print $2 }')"
          [ -z "$DENSITY_BEFORE" ] && DENSITY_BEFORE="reset"
        fi
        if [ "$arg" = "restore" ]; then restore_density; else "$ADB" shell wm density "$arg" >/dev/null; fi ;;
      fontscale)
        if [ -z "$FONTSCALE_BEFORE" ]; then
          FONTSCALE_BEFORE="$("$ADB" shell settings get system font_scale | tr -d '\r')"
          [ -z "$FONTSCALE_BEFORE" ] && FONTSCALE_BEFORE="null"
        fi
        if [ "$arg" = "restore" ]; then restore_fontscale; else "$ADB" shell settings put system font_scale "$arg" >/dev/null; fi ;;
      animscale)
        if [ -z "$ANIMSCALE_BEFORE" ]; then
          ANIMSCALE_BEFORE="$("$ADB" shell settings get global animator_duration_scale | tr -d '\r')"
          [ -z "$ANIMSCALE_BEFORE" ] && ANIMSCALE_BEFORE="null"
        fi
        if [ "$arg" = "restore" ]; then restore_animscale; else "$ADB" shell settings put global animator_duration_scale "$arg" >/dev/null; fi ;;
      talkback)
        if [ -z "$A11Y_SERVICES_BEFORE" ]; then
          A11Y_SERVICES_BEFORE="$("$ADB" shell settings get secure enabled_accessibility_services | tr -d '\r')"
          [ -z "$A11Y_SERVICES_BEFORE" ] && A11Y_SERVICES_BEFORE="null"
          A11Y_ENABLED_BEFORE="$("$ADB" shell settings get secure accessibility_enabled | tr -d '\r')"
          [ -z "$A11Y_ENABLED_BEFORE" ] && A11Y_ENABLED_BEFORE="null"
        fi
        if [ "$arg" = "on" ]; then
          "$ADB" shell settings put secure enabled_accessibility_services "$TALKBACK_SERVICE" >/dev/null
          "$ADB" shell settings put secure accessibility_enabled 1 >/dev/null
        else
          restore_talkback
        fi ;;
    esac || echo "  (\"${line}\" failed on the phone)"
    echo "  $(date +%T) did \"${line}\""
  done
}
trap 'stop_log; restore_talkback; restore_night; restore_density; restore_fontscale; restore_animscale; cleanup_server; release_lock' EXIT

STATUS="timeout"
for _ in $(seq 1 "$TIMEOUT"); do
  read_log
  tap_requests
  swipe_requests
  press_requests
  action_requests
  if grep -q '^\[acceptance\] done ' "$LOG_FILE"; then STATUS="done"; break; fi
  if [ -z "$("$ADB" shell pidof "$PACKAGE" | tr -d '\r')" ]; then
    sleep 1; read_log
    grep -q '^\[acceptance\] done ' "$LOG_FILE" && STATUS="done" || STATUS="exited"
    break
  fi
  sleep 1
done

VERDICT=0
node --input-type=module - "$LOG_FILE" "$STATUS" "$VARIANT" "$REPO" <<'NODE' || VERDICT=1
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

# ---- The App is updated while it was opened by a link; opening it again must not deliver that link
# again ---- From Android 17, after an App in the foreground is updated, the system UI
# (PackageUpdateActivity) relaunches the activity with the task's original intent plus
# FLAG_ACTIVITY_CLEAR_TASK, still carrying the original link. The acceptance main.js runs the whole
# suite on every launch, so it is swapped for one that only logs openurl
# (acceptance-android/relaunch/main.js)
echo
echo "== Updating the app while it was opened by a link, then opening it again"
RELAUNCH=0
( cd "$ROOT" && ./gradlew --quiet ":shell:assemble$VARIANT" \
    "-PnacreMainJs=$REPO/acceptance-android/relaunch/main.js" )
RELAUNCH_APK="$(ls "$ROOT"/shell/build/outputs/apk/"$(echo "$VARIANT" | tr '[:upper:]' '[:lower:]')"/*.apk | head -1)"
relaunch_seen() {
  sleep 3
  "$ADB" logcat -d -v raw -s "$TAG:V" | grep -c '^\[relaunch\] openurl nacre-test://relaunch/check' || true
}
"$ADB" install -r "$RELAUNCH_APK" >/dev/null
"$ADB" shell am force-stop "$PACKAGE"
"$ADB" logcat -c
# --activity-clear-task: makes this link the task's original intent. Without it, the launch goes
# into the task left from last time, whose original intent is still that launch without a link, so
# the system's relaunch carries no link either and nothing would be caught (measured)
"$ADB" shell am start -W --activity-clear-task -n "$PACKAGE/$ACTIVITY" -a android.intent.action.VIEW \
  -d "nacre-test://relaunch/check" >/dev/null
FIRST="$(relaunch_seen)"
# Update the App while it is in the foreground, then open it without a link (same as at the start of
# run-device.sh)
"$ADB" install -r "$RELAUNCH_APK" >/dev/null
"$ADB" shell am force-stop "$PACKAGE"
"$ADB" logcat -c
"$ADB" shell am start -W -n "$PACKAGE/$ACTIVITY" >/dev/null
SECOND="$(relaunch_seen)"
"$ADB" shell am force-stop "$PACKAGE"
if [ "$FIRST" -ge 1 ]; then
  echo "  ✓ 被链接冷启动：收到了 openurl"
else
  echo "  ✗ 被链接冷启动：没收到 openurl"; RELAUNCH=1
fi
if [ "$SECOND" -eq 0 ]; then
  echo "  ✓ 更新之后再打开：没有又收到那条链接"
else
  echo "  ✗ 更新之后再打开：又收到了那条链接（${SECOND} 次）"; RELAUNCH=1
fi

if [ "$VERDICT" -ne 0 ] || [ "$RELAUNCH" -ne 0 ]; then
  [ "$RELAUNCH" -ne 0 ] && echo "Acceptance failed (${VARIANT}): the part that updates the app while it was opened by a link, then opens it again" >&2
  exit 1
fi
