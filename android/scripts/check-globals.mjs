#!/usr/bin/env node
// Names Android puts on the global object must not collide with reserved names.
//
// The rule: Java classes are put on the global object by simple class name, and when a simple
// class name collides with a reserved name it gets an A in front (ImageDecoder → AImageDecoder).
// There are three kinds of reserved names:
//
// - JS built-ins and Web globals: globals declared in TypeScript's own lib.es*.d.ts, lib.dom.d.ts
//   and lib.webworker.d.ts, as pinned by acceptance/
// - Our own upper layer: globals declared in packages/types/nacre.d.ts
//
// Android's names are collected from defineNativeClass('X') and define(globalThis, 'X') in
// android/runtime/src/main/builtin/parts/. Names that equal a reserved name and really mean that
// same thing (requestAnimationFrame implemented per the Web, the upper layer's own application) are
// listed in SAME_THING.
//
// Usage: node android/scripts/check-globals.mjs (run npm ci in acceptance/ first; TypeScript is
// installed there)

import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tsLib = join(root, 'acceptance', 'node_modules', 'typescript', 'lib');
const partsDir = join(root, 'android', 'runtime', 'src', 'main', 'builtin', 'parts');
const nacreTypes = join(root, 'packages', 'types', 'nacre.d.ts');

// Same name as a reserved name and the same meaning too: not a Java class, so no A
const SAME_THING = new Set([
  'requestAnimationFrame', // the Web's per-frame callback, implemented per the Web
  'cancelAnimationFrame',
  'Application', // the upper layer's application, declared in nacre.d.ts
  'application',
  // The class of the upper layer's application.fileSystem, same name as on iOS. The Web interface
  // with the same name is an old API that is no longer recommended and not the same thing, but this
  // is our own upper layer, not a Java class, so no A
  'FileSystem',
]);

if (!existsSync(join(tsLib, 'lib.dom.d.ts'))) {
  console.error('check-globals: cannot find TypeScript\'s lib.dom.d.ts; run npm ci in acceptance/ first');
  process.exit(2);
}

// declare var X, declare function X, declare class X, declare const X…
function declaredGlobals(text) {
  const names = new Set();
  const re = /^declare\s+(?:var|let|const|function|class|abstract\s+class)\s+([A-Za-z_$][\w$]*)/gm;
  for (const m of text.matchAll(re)) names.add(m[1]);
  return names;
}

const reserved = new Map(); // name → where it comes from
const tsFiles = readdirSync(tsLib).filter((f) => /^lib\.(es|decorators|dom|webworker)[\w.]*\.d\.ts$/.test(f)).sort();
for (const f of tsFiles) {
  const from = f.startsWith('lib.es') || f.startsWith('lib.decorators') ? 'JS built-in' : 'Web global';
  for (const name of declaredGlobals(readFileSync(join(tsLib, f), 'utf8'))) {
    if (!reserved.has(name)) reserved.set(name, from);
  }
}
for (const name of declaredGlobals(readFileSync(nacreTypes, 'utf8'))) {
  if (!reserved.has(name)) reserved.set(name, 'Nacre global (nacre.d.ts)');
}

const defined = []; // { name, file }
for (const f of readdirSync(partsDir).filter((x) => x.endsWith('.js')).sort()) {
  const text = readFileSync(join(partsDir, f), 'utf8');
  for (const re of [/defineNativeClass\('([A-Za-z_$][\w$]*)'/g, /define\(globalThis, '([A-Za-z_$][\w$]*)'/g]) {
    for (const m of text.matchAll(re)) defined.push({ name: m[1], file: f });
  }
}

const clashes = defined.filter(({ name }) => reserved.has(name) && !SAME_THING.has(name));
if (clashes.length > 0) {
  for (const { name, file } of clashes) {
    console.error(`check-globals: ${file} defines ${name}, which clashes with a reserved name (${reserved.get(name)}); a Java class whose name clashes gets an A prefix: A${name}`);
  }
  process.exit(1);
}
const unused = [...SAME_THING].filter((name) => !defined.some((d) => d.name === name));
if (unused.length > 0) {
  console.error(`check-globals: Android no longer defines ${unused.join(', ')} from SAME_THING; remove them from the list`);
  process.exit(1);
}
console.log(`check-globals: none of the ${defined.length} names Android defines globally clash with a reserved name (${reserved.size} reserved names)`);
