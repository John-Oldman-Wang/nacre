#!/usr/bin/env bash
# Builds the example native module's library into @nacrejs/example-module: packages/example-module/
# maven/, a local Maven repository (not committed).
#
#   bash android/scripts/build-example-module.sh
#
# Holds one thing: the module's Release AAR with the pom and .module Gradle writes, at the
# coordinates of "dependency" in packages/example-module/nacre-android.json. In framework mode the
# generated project takes it from there; in source mode it builds android/example-module/ instead.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/.." && pwd)"
PKG="$REPO/packages/example-module"
OUT="$PKG/maven"
DEPENDENCY="$(node -p "require('$PKG/nacre-android.json').dependency")"
VERSION="${DEPENDENCY##*:}"
NAME="$(echo "$DEPENDENCY" | cut -d: -f2)"
GROUP_DIR="$(echo "$DEPENDENCY" | cut -d: -f1 | tr . /)"

# The module is compiled against the runtime, whose project needs these to be configured
bash "$ROOT/scripts/fetch-v8.sh"
bash "$ROOT/scripts/fetch-ada.sh"

WORK="$(cd "$(mktemp -d "${TMPDIR:-/tmp}/nacre-example-module.XXXXXX")" && pwd -P)"
trap 'rm -rf "$WORK"' EXIT
STAGE="$WORK/maven"
mkdir -p "$STAGE"

echo "== Example module $DEPENDENCY"
( cd "$ROOT" && ./gradlew --quiet :example-module:publishReleasePublicationToNacreRepository \
    "-Pnacre.version=$VERSION" "-Pnacre.mavenDir=$STAGE" )
test -f "$STAGE/$GROUP_DIR/$NAME/$VERSION/$NAME-$VERSION.aar" \
  || { echo "$GROUP_DIR/$NAME/$VERSION/$NAME-$VERSION.aar was not published" >&2; exit 1; }

rm -rf "$OUT"
mv "$STAGE" "$OUT"
echo "Built: ${OUT} ($(du -sh "$OUT" | cut -f1))"
