#!/usr/bin/env node
// Names Android puts on the global object must not collide with reserved names.
//
// The rule: Java classes are put on the global object by simple class name,
// and when a simple class name collides with a reserved name it gets an A in front (ImageDecoder ->
// AImageDecoder). There are three kinds of reserved names:
//
// - JS built-ins and Web globals: globals declared in TypeScript's own lib.es*.d.ts, lib.dom.d.ts
//   and lib.webworker.d.ts, as pinned by acceptance/
// - Our own upper layer: globals declared in packages/types/nacre.d.ts (shared by both platforms)
//   and packages/types/ios/application.d.ts
//
// One more rule: classes in different android.* packages with the same simple class name are named
// per the table in java-names.mjs (deprecated ones give way; the first one bound takes the simple
// class name, later ones get the last segment of their package name). Classes registered in Kotlin
// are checked one by one.
//
// Android's names are collected from defineNativeClass('X') and define(globalThis, 'X') in
// android/runtime/src/main/builtin/parts/. Names that equal a reserved name and really mean that
// same thing (requestAnimationFrame implemented per the Web, the upper layer's own application) are
// listed in SAME_THING.
//
// Usage: node android/scripts/check-globals.mjs (run npm ci in acceptance/ first; TypeScript is
// installed there)

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SAME_SIMPLE_NAME, globalName, reservedNames, splitJavaName } from './java-names.mjs';
import { kotlinClassMaps } from './bindgen/surface.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const partsDir = join(root, 'android', 'runtime', 'src', 'main', 'builtin', 'parts');
const ktDir = join(root, 'android', 'runtime', 'src', 'main', 'kotlin', 'nacre', 'runtime');

// Same name as a reserved name and the same meaning too: not a Java class, so no A
const SAME_THING = new Set([
  'requestAnimationFrame', // the Web's per-frame callback, implemented per the Web
  'cancelAnimationFrame',
  'Application', // the upper layer's application, same name as on iOS
  'application',
  // The class of the upper layer's application.fileSystem, same name as on iOS. The Web interface
  // with the same name is an old API that is no longer recommended and not the same thing, but this
  // is our own upper layer, not a Java class, so no A
  'FileSystem',
  // The upper layer's application.nativeModules and the module objects it gives, declared in
  // nacre.d.ts, shared with iOS
  'NativeModules',
  'NativeModule',
]);

let reserved;
try {
  reserved = reservedNames(root);
} catch (e) {
  console.error('check-globals: ' + e.message);
  process.exit(2);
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

// Java classes with the same name in different packages
const kotlin = readdirSync(ktDir).filter((f) => f.endsWith('.kt')).map((f) => ({ file: f, text: readFileSync(join(ktDir, f), 'utf8') }));
const sameName = [];
for (const [js, fqn] of kotlinClassMaps(kotlin)) {
  if (!fqn.startsWith('android.') || !Object.hasOwn(SAME_SIMPLE_NAME, splitJavaName(fqn).simple)) continue;
  let expected;
  try {
    expected = globalName(fqn, { reserved: new Set(reserved.keys()) });
  } catch (e) {
    sameName.push(`${fqn} (named ${js} in JS): ${e.message}`);
    continue;
  }
  if (expected !== js) sameName.push(`${fqn} is named ${js} in JS, but the table in java-names.mjs says it should be ${expected}`);
}
if (sameName.length > 0) {
  for (const line of sameName) console.error('check-globals: ' + line);
  process.exit(1);
}
console.log(`check-globals: none of the ${defined.length} names Android defines globally clash with a reserved name (${reserved.size} reserved names), ` +
            `and same-named Java classes are named per the table`);
