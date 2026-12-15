#!/usr/bin/env bash
# Builds @nacrejs/android-push's native library into packages/android-push/maven/, a local Maven
# repository (not committed).
#
#   bash android/scripts/build-push.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/.." && pwd)"
PKG="$REPO/packages/android-push"
OUT="$PKG/maven"
DEPENDENCY="$(node -p "require('$PKG/nacre-android.json').dependency")"
VERSION="${DEPENDENCY##*:}"
NAME="$(echo "$DEPENDENCY" | cut -d: -f2)"
GROUP_DIR="$(echo "$DEPENDENCY" | cut -d: -f1 | tr . /)"

# The module compiles against :runtime, whose Gradle configuration expects V8 and ada
bash "$ROOT/scripts/fetch-v8.sh"
bash "$ROOT/scripts/fetch-ada.sh"

WORK="$(cd "$(mktemp -d "${TMPDIR:-/tmp}/nacre-android-push.XXXXXX")" && pwd -P)"
trap 'rm -rf "$WORK"' EXIT
STAGE="$WORK/maven"
mkdir -p "$STAGE"

echo "== Android push module $DEPENDENCY"
( cd "$ROOT" && ./gradlew --quiet :push:publishReleasePublicationToNacreRepository \
    "-Pnacre.version=$VERSION" "-Pnacre.mavenDir=$STAGE" )
test -f "$STAGE/$GROUP_DIR/$NAME/$VERSION/$NAME-$VERSION.aar" \
  || { echo "$GROUP_DIR/$NAME/$VERSION/$NAME-$VERSION.aar was not published" >&2; exit 1; }

rm -rf "$OUT"
mv "$STAGE" "$OUT"
echo "Built: ${OUT} ($(du -sh "$OUT" | cut -f1))"
