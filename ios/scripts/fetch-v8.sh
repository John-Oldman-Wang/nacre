#!/usr/bin/env bash
# Download the prebuilt iOS V8 (from the GitHub Release of NativeScript/v8-buildscripts), verify
# SHA256 and extract to Vendor/v8/:
#   Vendor/v8/include/                 headers
#   Vendor/v8/lib/iphoneos/            arm64 static libraries for real devices
#   Vendor/v8/lib/iphonesimulator/     arm64 static libraries for the simulator
set -euo pipefail

RELEASE="v8-14.9.207.39-7"
VERSION="14.9.207.39"
BASE_URL="https://github.com/NativeScript/v8-buildscripts/releases/download/$RELEASE"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/Vendor/v8"
CACHE="$ROOT/Vendor/.v8-cache/$RELEASE"
STAMP="$DEST/.release"

if [ -f "$STAMP" ] && [ "$(cat "$STAMP")" = "$RELEASE" ] && [ "${1:-}" != "--force" ]; then
  echo "V8 $RELEASE is already installed (pass --force to reinstall)"
  exit 0
fi

mkdir -p "$CACHE"
fetch() {
  [ -f "$CACHE/$1" ] && return 0
  echo "Downloading $1"
  curl -fSL --retry 3 -o "$CACHE/$1.part" "$BASE_URL/$1"
  mv "$CACHE/$1.part" "$CACHE/$1"
}

DEVICE="v8-$VERSION-ios-arm64-device.tar.gz"
SIM="v8-$VERSION-ios-arm64-simulator.tar.gz"

fetch "$DEVICE"
fetch "$SIM"

# The expected hashes are hard-coded in the repository. The release's own SHA256SUMS is not enough:
# the checksum anchor comes from the same place as the files it checks, so it only catches transfer
# corruption, not replaced release assets (GitHub allows replacing assets without changing the tag).
# Update these two lines when upgrading V8.
SHA_DEVICE="1ab69f47e80fbe57832895e0a92bb7cb3ae76c1301b2d6845190a3bf72619045"
SHA_SIM="fdad2af000733cbf0e5d4fc07458bb0c75d3579a181b556e91548f4be84a5986"

echo "Verifying SHA256"
( cd "$CACHE" && printf '%s  %s\n%s  %s\n' \
    "$SHA_DEVICE" "$DEVICE" "$SHA_SIM" "$SIM" | shasum -a 256 -c - )

STAGE="$(mktemp -d)"
# Anything that didn't reach the end counts as failure: when bash 3.2 exits midway on an error, $?
# in the EXIT trap is 0; see the same comment in build-xcframework.sh
FINISHED=0
trap 'rm -rf "$STAGE"; [ "$FINISHED" = 1 ] || exit 1' EXIT
tar -xzf "$CACHE/$DEVICE" -C "$STAGE"
tar -xzf "$CACHE/$SIM" -C "$STAGE"

rm -rf "$DEST"
mkdir -p "$DEST/lib/iphoneos" "$DEST/lib/iphonesimulator"
cp -R "$STAGE/ios-arm64-device/include" "$DEST/include"
cp "$STAGE/ios-arm64-device/lib/"*.a "$DEST/lib/iphoneos/"
cp "$STAGE/ios-arm64-simulator/lib/"*.a "$DEST/lib/iphonesimulator/"
echo "$RELEASE" > "$STAMP"

echo "V8 $VERSION installed in Vendor/v8"
FINISHED=1
