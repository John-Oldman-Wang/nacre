#!/usr/bin/env bash
# Bundle a Nacre project's JS into its ios/JS/main.js.
#
#   bash ios/scripts/build-js.sh [project dir]     defaults to acceptance; may be an absolute path
#
# The bundling options are hard constraints, written in packages/ios/nacre-ios.json:
#   --format=iife        the runtime compiles a classic script; an ESM import throws
#   --platform=neutral   must not inject process / Buffer polyfills
#   no minification + utf8   error line numbers can only be matched by a person reading the output
set -euo pipefail
cd "$(dirname "$0")/../.."
PROJECT="${1:-acceptance}"

command -v npm >/dev/null || { echo "npm is required (bundling and type checking both use it)"; exit 1; }
[ -d "$PROJECT/node_modules" ] || (cd "$PROJECT" && npm install --silent)

# NACRE_ESBUILD_ARGS: extra arguments for the bundler, split on whitespace. The acceptance runner
# uses it to write "which steps to run" into the bundle (--define); see
# acceptance/scripts/verify.mjs
# shellcheck disable=SC2086
(cd "$PROJECT" && npm run --silent build -- ${NACRE_ESBUILD_ARGS:-})
OUT=$(node -p "require('$PWD/packages/ios/nacre-ios.json').js.outfile")
echo "Bundled: ${PROJECT}/${OUT} ($(wc -c < "$PROJECT/$OUT" | tr -d ' ') bytes)"
