#!/usr/bin/env bash
# Downloads the single-file version of ada (the Web-standard URL parser, the one Node.js uses),
# verifies the SHA256 and puts it in Vendor/ada/: ada.h, ada.cpp, LICENSE-MIT.
#
# The URL parsing glue is in core/url/; Android's CMakeLists.txt compiles it together with
# ada.cpp from here. iOS does not use it (iOS still uses NSURLComponents), and the iOS project does
# not reference either. ada is dual-licensed Apache-2.0 and MIT; we use it under MIT.
set -euo pipefail

VERSION="v4.1.1"
BASE_URL="https://github.com/ada-url/ada/releases/download/$VERSION"
LICENSE_URL="https://raw.githubusercontent.com/ada-url/ada/$VERSION/LICENSE-MIT"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/Vendor/ada"
STAMP="$DEST/.version"

if [ -f "$STAMP" ] && [ "$(cat "$STAMP")" = "$VERSION" ] && [ "${1:-}" != "--force" ]; then
  echo "ada $VERSION is already installed (pass --force to reinstall)"
  exit 0
fi

STAGE="$(mktemp -d)"
FINISHED=0
trap 'rm -rf "$STAGE"; [ "$FINISHED" = 1 ] || exit 1' EXIT

echo "Downloading ada $VERSION"
curl -fsSL --retry 3 -o "$STAGE/ada.h" "$BASE_URL/ada.h"
curl -fsSL --retry 3 -o "$STAGE/ada.cpp" "$BASE_URL/ada.cpp"
curl -fsSL --retry 3 -o "$STAGE/LICENSE-MIT" "$LICENSE_URL"

# The expected hashes are hard-coded in the repository; for the reason see ios/scripts/fetch-v8.sh.
# Update these three lines when upgrading
echo "Verifying SHA256"
( cd "$STAGE" && shasum -a 256 -c - <<SUMS
99fa32a2e31a61e17598775d9166d7e5b7e648b31e5f4b3b27de59dfb2951bf3  ada.h
e693ea65504493eda3a8bbdd0453819256dcace6a50a0f46a8ab1db330f2e98a  ada.cpp
af0d7d2cef91fc243cf4ad98570b03d1f26f5e0227cad0f5f4a7376e2feb3160  LICENSE-MIT
SUMS
)

rm -rf "$DEST"
mkdir -p "$DEST"
cp "$STAGE/ada.h" "$STAGE/ada.cpp" "$STAGE/LICENSE-MIT" "$DEST/"
echo "$VERSION" > "$STAMP"
echo "ada $VERSION installed in Vendor/ada"
FINISHED=1
