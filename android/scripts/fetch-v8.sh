#!/usr/bin/env bash
# Downloads the precompiled Android V8 (from the GitHub Release of NativeScript/v8-buildscripts),
# verifies the SHA256 and extracts it to Vendor/v8/:
#   Vendor/v8/include/          headers
#   Vendor/v8/lib/arm64-v8a/    arm64 static library libv8_monolith.a
#
# The same build as iOS (same RELEASE). It was compiled with NDK r29, so the runtime must also be
# compiled with r29: both sides statically link the same libc++, and a different major version
# breaks the ABI. It has pointer compression on (the library defines v8::internal::MainCage::base_),
# so the runtime must be compiled with V8_COMPRESS_POINTERS and V8_31BIT_SMIS_ON_64BIT_ARCH defined;
# see runtime/src/main/cpp/CMakeLists.txt.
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

ARM64="v8-$VERSION-android-arm64-v8a.tar.gz"
fetch "$ARM64"

# The expected hash is hard-coded in the repository; for the reason see the same comment in
# ios/scripts/fetch-v8.sh. Update this line when upgrading V8.
SHA_ARM64="3cb942ab2bea0413073c88e735ee558c6fc120391ba85b6b10193ea130f2d231"

echo "Verifying SHA256"
( cd "$CACHE" && printf '%s  %s\n' "$SHA_ARM64" "$ARM64" | shasum -a 256 -c - )

STAGE="$(mktemp -d)"
FINISHED=0
trap 'rm -rf "$STAGE"; [ "$FINISHED" = 1 ] || exit 1' EXIT
tar -xzf "$CACHE/$ARM64" -C "$STAGE"

rm -rf "$DEST"
mkdir -p "$DEST/lib/arm64-v8a"
cp -R "$STAGE/android-arm64-v8a/include" "$DEST/include"
cp "$STAGE/android-arm64-v8a/lib/"*.a "$DEST/lib/arm64-v8a/"
echo "$RELEASE" > "$STAMP"

echo "V8 $VERSION installed in Vendor/v8"
FINISHED=1
