#!/usr/bin/env bash
# Bundle a Nacre project's JS with its own build script (npm run build), into the file the "entry"
# of its nacre.config.json names (acceptance: dist/main.js). nacre generate copies that file into
# the generated project, so run this first.
#
#   bash ios/scripts/build-js.sh [project dir]     defaults to acceptance; may be an absolute path
#
# A project with no build script (its JS written as one main.js) is left as it is.
#
# The bundling options are hard constraints of the runtime, so the build script must keep them:
#   --format=iife        the runtime compiles a classic script; an ESM import throws
#   --platform=neutral   must not inject process / Buffer polyfills
#   no minification + utf8   error line numbers can only be matched by a person reading the output
set -euo pipefail
cd "$(dirname "$0")/../.."
PROJECT="${1:-acceptance}"
ABS=$(cd "$PROJECT" && pwd)

command -v npm >/dev/null || { echo "npm is required (bundling and type checking both use it)"; exit 1; }
ENTRY=$(node -p "require('$ABS/nacre.config.json').entry || 'main.js'")
HAS_BUILD=$(node -p "Boolean(((require('$ABS/package.json').scripts) || {}).build)")
if [ "$HAS_BUILD" != "true" ]; then
  echo "No build script in ${PROJECT}/package.json: using ${PROJECT}/${ENTRY} as it is"
  exit 0
fi
[ -d "$ABS/node_modules" ] || (cd "$ABS" && npm install --silent)

# NACRE_ESBUILD_ARGS: extra arguments for the bundler, split on whitespace. The acceptance runner
# uses it to write "which steps to run" into the bundle (--define); see
# acceptance/scripts/verify.mjs
# shellcheck disable=SC2086
(cd "$ABS" && npm run --silent build -- ${NACRE_ESBUILD_ARGS:-})
echo "Bundled: ${PROJECT}/${ENTRY} ($(wc -c < "$ABS/$ENTRY" | tr -d ' ') bytes)"
