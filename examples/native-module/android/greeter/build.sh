#!/usr/bin/env bash
# Builds the module's library into maven/, a local Maven repository the generated app reads it
# from. The app's npm run build:module runs it; run it again after changing the Kotlin code.
# Needs a JDK (17 or later) and ANDROID_HOME, the same as building the app.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
APP="$(cd "$HERE/.." && pwd)"
NACRE="$APP/node_modules/@nacrejs/android"
[ -f "$NACRE/nacre-android.json" ] || { echo "No $NACRE: run npm install in $APP first" >&2; exit 1; }
: "${ANDROID_HOME:?set ANDROID_HOME first (the location of the Android SDK)}"
RUNTIME_VERSION="$(node -p "require('$NACRE/nacre-android.json').runtimeVersion")"

rm -rf "$HERE/maven"
# The Gradle wrapper that comes with @nacrejs/android (the same Gradle the app is built with)
sh "$NACRE/template/gradlew" --quiet -p "$HERE" publishReleasePublicationToPackageRepository \
  "-Pnacre.android=$NACRE" "-Pnacre.runtimeVersion=$RUNTIME_VERSION"
echo "Built $HERE/maven (compiled against Nacre runtime $RUNTIME_VERSION)"
