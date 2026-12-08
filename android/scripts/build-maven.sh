#!/usr/bin/env bash
# Builds the precompiled runtime in @nacrejs/android: packages/android/maven/, a local Maven
# repository (not committed).
#
#   bash android/scripts/build-maven.sh
#
# It contains two things:
#   - nacre:runtime: the runtime's Release AAR, with the pom and .module Gradle writes, versioned by
#     runtimeVersion in nacre-android.json
#   - the libraries the runtime and the host shell depend on, with unchanged coordinates, as they
#     are: a temporary project is generated in source mode, Gradle lists the app module's Debug and
#     Release compile and runtime dependencies (list-components.init.gradle.kts), and each is
#     downloaded from Google's repository or Maven Central and verified (maven-mirror.mjs). They are
#     listed from the generated project rather than from the runtime alone: libraries the host shell
#     needs (splash screen) and the Kotlin standard library the Android plugin adds to the app are
#     included too
#
# In framework mode the generated project takes libraries from here first. Whether the package is
# complete is verified by scripts/smoke-android.sh building once with only this repository.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/.." && pwd)"
PKG="$REPO/packages/android"
OUT="$PKG/maven"
VERSION="$(node -p "require('$PKG/nacre-android.json').runtimeVersion")"

bash "$ROOT/scripts/fetch-v8.sh"
bash "$ROOT/scripts/fetch-ada.sh"

# Use the real path: on macOS the temporary directory is under /var, which is a link to
# /private/var, and Gradle cannot find relative paths computed from it
WORK="$(cd "$(mktemp -d "${TMPDIR:-/tmp}/nacre-maven.XXXXXX")" && pwd -P)"
trap 'rm -rf "$WORK"' EXIT
STAGE="$WORK/maven"
mkdir -p "$STAGE"

echo "== Runtime nacre:runtime:$VERSION"
( cd "$ROOT" && ./gradlew --quiet :runtime:publishReleasePublicationToNacreRepository \
    "-Pnacre.version=$VERSION" "-Pnacre.mavenDir=$STAGE" )
test -f "$STAGE/nacre/runtime/$VERSION/runtime-$VERSION.aar" \
  || { echo "nacre/runtime/$VERSION/runtime-$VERSION.aar was not published" >&2; exit 1; }

echo "== Listing the libraries the generated project needs"
APP="$WORK/app"
mkdir -p "$APP/node_modules/@nacrejs"
ln -s "$PKG" "$APP/node_modules/@nacrejs/android"
echo '{}' > "$APP/package.json"
echo '{ "platform": "android", "name": "Components", "applicationId": "com.example.components" }' \
  > "$APP/nacre.config.json"
# nacre generate copies the project's JS entry into the generated project, so there has to be one
echo '' > "$APP/main.js"
node "$REPO/packages/cli/bin/nacre.js" generate "$APP" --runtime=source --runtime-path="$ROOT" >/dev/null
( cd "$APP/android" && ./gradlew --quiet --no-configuration-cache \
    --init-script "$ROOT/scripts/list-components.init.gradle.kts" :app:nacreListComponents ) \
  > "$WORK/components.txt"

echo "== Downloading and verifying these libraries"
node "$ROOT/scripts/maven-mirror.mjs" "$WORK/components.txt" "$STAGE"

# Only replace the old repository in the package once everything is in place
rm -rf "$OUT"
mv "$STAGE" "$OUT"
echo "Built: ${OUT} ($(du -sh "$OUT" | cut -f1))"
