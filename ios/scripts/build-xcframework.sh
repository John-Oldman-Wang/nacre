#!/usr/bin/env bash
# Build the deliverables: Nacre.xcframework, plus one for each split-out capability
# (NacreKeychain.xcframework…). Each is combined from two slices, real device and simulator.
#
# The core's product goes in packages/ios/ (it is part of @nacrejs/ios), each capability's product
# in its own package (packages/keychain/…). None of them are committed.
set -euo pipefail
cd "$(dirname "$0")/../.."

# Intermediate products go in a directory that is **different on every run**, deleted afterwards. A
# fixed ios/build/xcframework breaks when two packaging runs overlap: the later one clears the
# directory on start, and the earlier one loses its intermediate products halfway through
mkdir -p ios/build
BUILD="$(mktemp -d ios/build/xcframework.XXXXXX)"
trap 'rm -rf "$BUILD"' EXIT

# Frameworks to build, each entry "target=product path". The core goes in @nacrejs/ios; each
# capability in its **own package** (packages/<package>/, recognized by a nacre-ios.json with
# capability). Target and product names are read from the capability package's manifest, the same
# one the CLI reads, so the two cannot drift.
BUILDS="Nacre=packages/ios/Nacre.xcframework $(node -e "
const fs = require('fs'), path = require('path');
for (const dir of fs.readdirSync('packages').sort()) {
  const file = path.join('packages', dir, 'nacre-ios.json');
  if (!fs.existsSync(file)) continue;
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (manifest.capability) process.stdout.write(manifest.target + '=packages/' + dir + '/' + manifest.xcframework + ' ');
}")"

command -v xcodegen >/dev/null || { echo "Install XcodeGen first: brew install xcodegen"; exit 1; }

bash ios/scripts/fetch-v8.sh
(cd ios && xcodegen generate --quiet)


for build in $BUILDS; do
  scheme="${build%%=*}"
  OUT="${build#*=}"
  # Two slices. Only SKIP_INSTALL=NO puts the framework into the archive;
  # BUILD_LIBRARY_FOR_DISTRIBUTION lets other projects reference it safely
  for pair in "generic/platform=iOS:device" "generic/platform=iOS Simulator:simulator"; do
    dest="${pair%:*}"
    name="${pair##*:}"
    echo "Building the $name slice of $scheme..."
    # **Check xcodebuild's own exit code.** Piping the output into grep with || true at the end
    # ignores an archive failure together with "no matching line in the log", and then only checking
    # whether the product directory exists is not enough: the directory existing does not mean the
    # archive succeeded. The full log stays in a file; on failure the error lines and the log
    # location are printed
    LOG="$BUILD/$scheme-$name.log"
    status=0
    xcodebuild archive \
      -project ios/Nacre.xcodeproj -scheme "$scheme" -configuration Release \
      -destination "$dest" -archivePath "$BUILD/$scheme-$name.xcarchive" \
      SKIP_INSTALL=NO BUILD_LIBRARY_FOR_DISTRIBUTION=YES \
      CODE_SIGNING_ALLOWED=NO -quiet > "$LOG" 2>&1 || status=$?
    if [ "$status" -ne 0 ]; then
      echo "Building the $name slice of $scheme failed (xcodebuild exit code $status):"
      grep -E " error: |BUILD FAILED|ARCHIVE FAILED" "$LOG" | head -20 || true
      # On failure keep the log for a person to read (the intermediate directory is deleted on exit)
      KEEP="ios/build/xcframework-failed-$scheme-$name.log"
      cp "$LOG" "$KEEP"
      echo "Full log: $KEEP"
      exit 1
    fi
    test -d "$BUILD/$scheme-$name.xcarchive/Products/Library/Frameworks/$scheme.framework" \
      || { echo "No $name slice of $scheme was produced"; exit 1; }
  done

  # Assemble in the intermediate directory first and only then replace the old product: on failure
  # the old one is still there, and no half-deleted package is left behind
  xcodebuild -create-xcframework \
    -framework "$BUILD/$scheme-device.xcarchive/Products/Library/Frameworks/$scheme.framework" \
    -framework "$BUILD/$scheme-simulator.xcarchive/Products/Library/Frameworks/$scheme.framework" \
    -output "$BUILD/$scheme.xcframework" >/dev/null
  # It only counts when both slices exist and both contain a binary
  for slice in ios-arm64 ios-arm64-simulator; do
    test -f "$BUILD/$scheme.xcframework/$slice/$scheme.framework/$scheme" \
      || { echo "$scheme.xcframework has no binary for the $slice slice"; exit 1; }
  done
  rm -rf "$OUT"
  mv "$BUILD/$scheme.xcframework" "$OUT"

  echo "Built: $OUT ($(du -sh "$OUT" | cut -f1))"
done
