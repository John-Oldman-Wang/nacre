#!/usr/bin/env bash
# Pre-release dry run for Android: go through it the way a real user would, in framework mode.
#
#   bash scripts/smoke-android.sh
#
# Packs @nacrejs/cli, @nacrejs/android and @nacrejs/types into tarballs, creates a new project
# outside the repository with the packed CLI (nacre create, the way a user starts), **installs only
# these tarballs** (plus TypeScript), type checks, generates the project (no --runtime, i.e.
# framework mode) -> builds Debug and Release. The acceptance tests always run in source mode,
# pointing straight at the directories in the repository; only here can we verify "after packing
# into npm packages and installing them, are the runtime and the libraries in the package enough".
#
# During the build the app's libraries may only come from the package's maven/: google() and
# mavenCentral() are not used for the app's Debug and Release compile and runtime dependencies
# (notForConfigurations), only for build tools (aapt2, the Kotlin compiler and the like, which are
# fetched from the network anyway and are not in the package). If a library is missing from the
# package, the build fails.
#
# scripts/release.mjs pack checks and packs every package, the iOS frameworks included, which are not
# built where this runs (Linux in CI), so this packs the packages it needs with npm pack directly.
# Requires android/scripts/build-maven.sh to have run, and ANDROID_HOME to be set.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
: "${ANDROID_HOME:?set ANDROID_HOME first (the location of the Android SDK)}"

step() { echo; echo "== $1"; }

step "Check what was built for @nacrejs/android"
node "$ROOT/scripts/release.mjs" check-android

# Use the real path: macOS's temporary directory is under /var, which is a link to /private/var
WORK="$(cd "$(mktemp -d "${TMPDIR:-/tmp}/nacre-smoke-android.XXXXXX")" && pwd -P)"
echo "Smoke test directory: $WORK"

step "Pack the tarballs"
mkdir -p "$WORK/npm"
PACKAGES="cli android types"
for name in $PACKAGES; do
  (cd "$ROOT/packages/$name" && npm pack --silent --pack-destination "$WORK/npm" >/dev/null)
done
VERSION="$(node -p "require('$ROOT/packages/android/package.json').version")"
tarball() { echo "$WORK/npm/nacrejs-$1-$VERSION.tgz"; }
ls -l "$WORK/npm" | awk 'NR>1 { printf "  %s  %.1f MB\n", $9, $5 / 1048576 }'

step "Create a project outside the repository with the packed CLI"
# The CLI is installed on its own first, the way npx runs it before there is a project
npm install --prefix "$WORK/cli" --no-audit --no-fund "$(tarball cli)" > "$WORK/npm-install-cli.log" 2>&1 \
  || { cat "$WORK/npm-install-cli.log"; exit 1; }
"$WORK/cli/node_modules/.bin/nacre" create "$WORK/app" --platform android --name Smoke --id com.example.smoke \
  --no-install
APP="$WORK/app"
cd "$APP"
for file in package.json nacre.config.json tsconfig.json main.js icon-foreground.png .gitignore; do
  test -f "$file" || { echo "nacre create did not write $file"; exit 1; }
done

step "Install only the tarballs"
npm install -D --no-audit --no-fund "$(tarball cli)" "$(tarball android)" "$(tarball types)" typescript@5.9.3 \
  > "$WORK/npm-install.log" 2>&1 || { cat "$WORK/npm-install.log"; exit 1; }
for name in $PACKAGES; do
  if [ -L "node_modules/@nacrejs/$name" ]; then
    echo "node_modules/@nacrejs/$name is a link, not an installed package"; exit 1
  fi
done
AAR="maven/nacre/runtime/$VERSION/runtime-$VERSION.aar"
cmp "node_modules/@nacrejs/android/$AAR" "$ROOT/packages/android/$AAR"
diff -r "node_modules/@nacrejs/android/maven" "$ROOT/packages/android/maven" > /dev/null \
  || { echo "The installed maven/ differs from the one built in the repository"; exit 1; }
test -f node_modules/@nacrejs/android/LICENSE.md
test -f node_modules/@nacrejs/android/THIRD-PARTY-NOTICES.md
test -f node_modules/@nacrejs/cli/templates/android/main.js || { echo "The templates were not shipped"; exit 1; }
echo "Installed packages are intact: real directories, maven/ identical file by file to the one built in the repository, license and third-party notices present"

step "Type check"
npm run check --silent

step "Generate the project (framework mode)"
npx nacre generate .
grep -q 'exclusiveContent' android/settings.gradle.kts || { echo "The generated settings are not in framework mode"; exit 1; }
cmp main.js android/app/src/main/assets/main.js || { echo "generate did not copy main.js into android/"; exit 1; }

step "The app's libraries may only come from the package"
# Replace google() and mavenCentral() in dependencyResolutionManagement with versions excluded from
# the app's four configurations. Those in pluginManagement are left alone (the Android plugin itself
# is fetched from the network as usual)
node - android/settings.gradle.kts <<'EOF'
const fs = require('fs');
const file = process.argv[2];
const text = fs.readFileSync(file, 'utf8');
const at = text.indexOf('dependencyResolutionManagement');
const before = text.slice(0, at);
let after = text.slice(at);
const open = '        google()\n        mavenCentral()\n';
if (!after.includes(open)) { console.error('settings.gradle.kts has no google(), mavenCentral() for dependencies'); process.exit(1); }
const app = '"debugCompileClasspath", "debugRuntimeClasspath", "releaseCompileClasspath", "releaseRuntimeClasspath"';
const limited = (repo) => '        ' + repo + ' {\n            content { notForConfigurations(' + app + ') }\n        }\n';
after = after.replace(open, limited('google') + limited('mavenCentral'));
fs.writeFileSync(file, before + after);
EOF
sed -n '/dependencyResolutionManagement/,/^}/p' android/settings.gradle.kts

step "Build Debug and Release"
if ! (cd android && ./gradlew --quiet :app:assembleDebug :app:assembleRelease) > "$WORK/gradle.log" 2>&1; then
  grep -E "Could not (find|resolve)|What went wrong|> " "$WORK/gradle.log" | head -30 || true
  echo "Full log: $WORK/gradle.log"
  exit 1
fi
for apk in android/app/build/outputs/apk/debug/app-debug.apk android/app/build/outputs/apk/release/app-release-unsigned.apk; do
  test -f "$apk" || { echo "Missing $apk"; exit 1; }
  # Save the listing to a file before searching it: in a pipe, grep -q exits as soon as it finds a
  # match, unzip gets SIGPIPE, and pipefail would mark the whole pipeline as failed
  unzip -l "$apk" > "$WORK/apk-files.txt"
  grep -q 'lib/arm64-v8a/libnacre.so' "$WORK/apk-files.txt" || { echo "$apk has no libnacre.so"; exit 1; }
  grep -q 'assets/main.js' "$WORK/apk-files.txt" || { echo "$apk has no main.js"; exit 1; }
done
echo "Built: the Debug and Release packages both contain the runtime and main.js"

echo
echo "Smoke test passed (version ${VERSION}, build only, not run on a phone)"
rm -rf "${WORK:?}"
