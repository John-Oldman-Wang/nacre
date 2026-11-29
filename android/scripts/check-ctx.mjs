#!/usr/bin/env node
// Names passed between Android's built-in scripts through ctx: every name taken must have been put
// there by someone, and each name may only be put once.
//
// The built-in script is a series of parts: the ones from core/builtin/parts/ that Android uses
// (corePartsInUse in android/runtime/build.gradle.kts) plus
// android/runtime/src/main/builtin/parts/, run together in file-name order and sharing one ctx:
// earlier parts put internal functions on it, later ones take them from it. Taking a name nobody
// put does not fail on the spot; it yields undefined, and only throws when user code reaches the
// line that uses it; putting the same name twice silently overwrites the first. This is easiest to
// miss when renaming, moving files or deleting functions, and acceptance tests only catch it if
// they reach that line. The rules are the same as section 11 of iOS's ios/scripts/check-api.sh, and
// only the source is read:
//
// - Taken at load time (const { ... } = ctx, and ctx.xxx at the top level of a part): must have
//   been put by a part that runs earlier
// - Taken at call time (ctx.xxx inside a function): it is enough that any part puts it, since all
//   parts have run by then
// - The same name may not be put once each by two parts
//
// Usage: node android/scripts/check-ctx.mjs [directory with parts ...]
//   Without arguments it checks the ones in the repository; with directories it only checks the .js
//   files in them (for self-testing: a copy with deliberate mistakes)

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

// Names core explicitly allows platforms not to provide (marked optional in core/builtin/README.md;
// checked for presence where used): Android does not provide these
const OPTIONAL = new Map([
  ['makePlatformError', '05-dom-exception.js: platform-specific errors are built by the platform; without it, an Error with a name'],
  ['platformCloneClasses', '28-web-globals.js: the platform-only pure JS classes, which structuredClone must refuse to clone'],
]);

/** The parts to check, in execution order (file name) */
function partFiles() {
  const dirs = process.argv.slice(2);
  if (dirs.length > 0) {
    return dirs.flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.js')).map((f) => join(d, f)))
      .sort((a, b) => basename(a).localeCompare(basename(b)));
  }
  const gradle = readFileSync(join(root, 'android', 'runtime', 'build.gradle.kts'), 'utf8');
  const list = /val corePartsInUse = listOf\(([\s\S]*?)\)/.exec(gradle);
  if (list === null) fail('corePartsInUse not found in build.gradle.kts; check-ctx.mjs needs updating');
  const core = [...list[1].matchAll(/"([^"]+\.js)"/g)].map((m) => join(root, 'core', 'builtin', 'parts', m[1]));
  for (const f of core) if (!existsSync(f)) fail(basename(f) + ' is listed in corePartsInUse but is not in core/builtin/parts/');
  const ownDir = join(root, 'android', 'runtime', 'src', 'main', 'builtin', 'parts');
  const own = readdirSync(ownDir).filter((f) => f.endsWith('.js')).map((f) => join(ownDir, f));
  return [...core, ...own].sort((a, b) => basename(a).localeCompare(basename(b)));
}

function fail(message) {
  console.error('check-ctx: ' + message);
  process.exit(2);
}

/**
 * Removes comments (replaced with spaces, keeping line numbers). ctx inside strings is not handled:
 * the regexes below only look for code shapes
 */
function stripComments(text) {
  const blockless = text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  return blockless.replace(/(^|[^:'"`])\/\/[^\n]*/gm, '$1');
}

/** The content inside balanced braces, starting at start (right after the {) */
function bracedBody(text, start) {
  let depth = 1;
  let i = start;
  while (depth > 0 && i < text.length) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') depth--;
    i++;
  }
  return text.slice(start, i - 1);
}

/** Which names this part puts on ctx, which it takes at load time, and which at call time */
function ctxNames(file) {
  const text = stripComments(readFileSync(file, 'utf8'));
  const provides = new Set();
  const eager = new Set();
  const lazy = new Set();
  // Put: Object.assign(ctx, { a, b: expression, ... })
  for (const m of text.matchAll(/Object\.assign\(ctx,\s*\{/g)) {
    const body = bracedBody(text, m.index + m[0].length);
    let depth = 0;
    let token = '';
    for (const ch of body + ',') {
      if ('({['.includes(ch)) depth++;
      else if (')}]'.includes(ch)) depth--;
      if (ch === ',' && depth === 0) {
        const name = /^\s*(\w+)\s*(?::|$)/.exec(token);
        if (name !== null) provides.add(name[1]);
        token = '';
      } else {
        token += ch;
      }
    }
  }
  // Put: ctx.xxx = ...
  for (const m of text.matchAll(/\bctx\.(\w+)\s*=(?!=)/g)) provides.add(m[1]);
  // Take: const { a, b: alias } = ctx;
  for (const m of text.matchAll(/\{([^{}]*)\}\s*=\s*ctx\s*;/g)) {
    for (const item of m[1].split(',')) {
      const name = /^\s*(\w+)/.exec(item);
      if (name !== null) eager.add(name[1]);
    }
  }
  // Take: ctx.xxx (not an assignment). At the top level of a part (indented two spaces, no =>
  // before it) it counts as load time, otherwise as call time
  for (const line of text.split('\n')) {
    if (/^\s*Object\.assign\(ctx/.test(line)) continue;
    for (const m of line.matchAll(/\bctx\.(\w+)\b(?!\s*=(?!=))/g)) {
      const outer = /^ {2}\S/.test(line) && !line.slice(0, m.index).includes('=>');
      (outer ? eager : lazy).add(m[1]);
    }
  }
  return { file, provides, eager, lazy };
}

const parts = partFiles().map(ctxNames);
const short = (f) => basename(f);
const provided = new Map(); // name -> the part that puts it (in execution order)
for (const p of parts) {
  for (const name of p.provides) {
    if (!provided.has(name)) provided.set(name, []);
    provided.get(name).push(p.file);
  }
}
const totalEager = parts.reduce((n, p) => n + p.eager.size, 0);
if (parts.length === 0) fail('no parts found; check-ctx.mjs needs updating');
// There are parts, yet no "put" or "take" could be extracted: the regexes here no longer match, it
// is not that there are none
if (provided.size === 0 || totalEager === 0) {
  fail('could not extract the names passed between parts through ctx (' + provided.size + ' provided, ' + totalEager +
       ' taken); check-ctx.mjs needs updating');
}

const problems = [];
for (const [name, files] of [...provided].sort(([a], [b]) => a.localeCompare(b))) {
  if (files.length > 1) {
    problems.push(name + ' is provided ' + files.length + ' times: ' + files.map(short).join(', ') + '. The later one overwrites the earlier one');
  }
}
const seen = new Set();
for (const p of parts) {
  for (const name of [...p.eager].sort()) {
    if (seen.has(name) || p.provides.has(name)) continue;
    const where = provided.get(name);
    if (where !== undefined) {
      problems.push(short(p.file) + ' takes ctx.' + name + ' at load time, but only ' + short(where[0]) + ', which runs later, provides it');
    } else {
      problems.push(short(p.file) + ' takes ctx.' + name + ', which no part provides');
    }
  }
  for (const name of [...p.lazy].sort()) {
    if (!provided.has(name) && !OPTIONAL.has(name)) {
      problems.push(short(p.file) + ' uses ctx.' + name + ', which no part provides');
    }
  }
  for (const name of p.provides) seen.add(name);
}

if (problems.length > 0) {
  console.log('check-ctx: found ' + problems.length + ' problems\n');
  for (const line of problems) console.log('  ✗ ' + line);
  process.exit(1);
}
console.log('check-ctx: the names passed through ctx match across all ' + parts.length + ' parts (' + provided.size + ' names on ctx)');
