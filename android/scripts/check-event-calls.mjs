#!/usr/bin/env node
// The built-in scripts never call dispatchEvent / addEventListener / removeEventListener on an
// object, nor take them from EventTarget.prototype themselves; they use ctx.dispatchEventOn,
// ctx.addEventListenerOn and ctx.removeEventListenerOn.
//
// The same as in browsers: an event the runtime dispatches itself, or a listener it registers
// itself, does not go through those methods on the object. A subclass can override them (a JS class
// extending View) and code can replace them on one object (signal.dispatchEvent = …); either way
// the runtime's own events and listeners must keep working, and only calls written in JS go through
// the replacement. The three ctx functions call the methods EventTarget.prototype had when the
// built-in scripts loaded.
//
// A call written as obj.dispatchEvent(...) works and passes every test that doesn't override the
// method, so this is checked here. Any `.dispatchEvent` (and the other two) counts, called or not:
// EventTarget.prototype.addEventListener.call(…) reads the prototype at call time, after code may
// have replaced it there. `super.dispatchEvent(...)` is allowed. Code inside template
// literals is skipped: that is the page side of the web view, which runs in the web page, not in
// the runtime. The rules are the same as section 13 of iOS's ios/scripts/check-api.sh.
//
// Usage: node android/scripts/check-event-calls.mjs [directory with parts ...]
//   Without arguments it checks the parts Android runs (corePartsInUse in
//   android/runtime/build.gradle.kts plus android/runtime/src/main/builtin/parts/); with directories
//   it only checks the .js files in them (for self-testing: a copy with deliberate mistakes)

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function fail(message) {
  console.error('check-event-calls: ' + message);
  process.exit(2);
}

/** The parts to check */
function partFiles() {
  const dirs = process.argv.slice(2);
  if (dirs.length > 0) {
    return dirs.flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.js')).map((f) => join(d, f)));
  }
  const gradle = readFileSync(join(root, 'android', 'runtime', 'build.gradle.kts'), 'utf8');
  const list = /val corePartsInUse = listOf\(([\s\S]*?)\)/.exec(gradle);
  if (list === null) fail('corePartsInUse not found in build.gradle.kts; check-event-calls.mjs needs updating');
  const core = [...list[1].matchAll(/"([^"]+\.js)"/g)].map((m) => join(root, 'core', 'builtin', 'parts', m[1]));
  for (const f of core) if (!existsSync(f)) fail(basename(f) + ' is listed in corePartsInUse but is not in core/builtin/parts/');
  const ownDir = join(root, 'android', 'runtime', 'src', 'main', 'builtin', 'parts');
  const own = readdirSync(ownDir).filter((f) => f.endsWith('.js')).map((f) => join(ownDir, f));
  return [...core, ...own];
}

/** Blanks out a match, keeping its line breaks so line numbers stay right */
const blank = (m) => m.replace(/[^\n]/g, ' ');

/** Removes comments and template literals, keeping line numbers */
function code(text) {
  const noBlock = text.replace(/\/\*[\s\S]*?\*\//g, blank);
  const noLine = noBlock.replace(/(^|[^:'"`\\])\/\/[^\n]*/gm, (m, before) => before + blank(m.slice(before.length)));
  return noLine.replace(/`(?:\\[\s\S]|[^`\\])*`/g, blank);
}

const CALL = /(\bsuper\s*)?\.\s*(dispatchEvent|addEventListener|removeEventListener)\b/g;

const files = partFiles();
if (files.length === 0) fail('no parts found; check-event-calls.mjs needs updating');
const problems = [];
for (const file of files) {
  const lines = code(readFileSync(file, 'utf8')).split('\n');
  lines.forEach((line, i) => {
    for (const m of line.matchAll(CALL)) {
      if (m[1] !== undefined) continue;
      problems.push(relative(root, file) + ':' + (i + 1) + ' uses .' + m[2] + '; use ctx.' + m[2] +
                    'On(target, …) so an override or replacement of the method doesn\'t intercept the runtime');
    }
  });
}

if (problems.length > 0) {
  console.log('check-event-calls: found ' + problems.length + ' problems\n');
  for (const line of problems) console.log('  ✗ ' + line);
  process.exit(1);
}
console.log('check-event-calls: none of the ' + files.length + ' parts uses dispatchEvent / addEventListener / ' +
            'removeEventListener on an object');
