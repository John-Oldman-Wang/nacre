#!/usr/bin/env bash
# Builds @nacrejs/android-barcode's native library into packages/android-barcode/maven/
# (not committed).
#
#   bash android/scripts/build-barcode.sh
#
# Publishes the Release AAR with pom and .module metadata at the coordinates in
# packages/android-barcode/nacre-android.json.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/.." && pwd)"
PKG="$REPO/packages/android-barcode"
OUT="$PKG/maven"
DEPENDENCY="$(node -p "require('$PKG/nacre-android.json').dependency")"
VERSION="${DEPENDENCY##*:}"
NAME="$(echo "$DEPENDENCY" | cut -d: -f2)"
GROUP_DIR="$(echo "$DEPENDENCY" | cut -d: -f1 | tr . /)"

bash "$ROOT/scripts/fetch-v8.sh"
bash "$ROOT/scripts/fetch-ada.sh"

WORK="$(cd "$(mktemp -d "${TMPDIR:-/tmp}/nacre-android-barcode.XXXXXX")" && pwd -P)"
trap 'rm -rf "$WORK"' EXIT
STAGE="$WORK/maven"
mkdir -p "$STAGE"

echo "== Android barcode module $DEPENDENCY"
( cd "$ROOT" && ./gradlew --quiet :barcode:publishReleasePublicationToNacreRepository \
    "-Pnacre.version=$VERSION" "-Pnacre.mavenDir=$STAGE" )
test -f "$STAGE/$GROUP_DIR/$NAME/$VERSION/$NAME-$VERSION.aar" \
  || { echo "$GROUP_DIR/$NAME/$VERSION/$NAME-$VERSION.aar was not published" >&2; exit 1; }

rm -rf "$OUT"
mv "$STAGE" "$OUT"
echo "Built: ${OUT} ($(du -sh "$OUT" | cut -f1))"
