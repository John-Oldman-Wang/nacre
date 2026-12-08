#!/usr/bin/env node
// bindgen's command-line entry. Three commands, none of which touch the runtime's existing files:
//
//   node ios/scripts/bindgen/bindgen.mjs extract [framework…]
//       headers -> ios/build/bindgen/<framework>.json
//   node ios/scripts/bindgen/bindgen.mjs report
//       compare with the hand-written type definitions -> ios/build/bindgen/report.md: which
//       members each bound class still lacks
//   node ios/scripts/bindgen/bindgen.mjs scaffold <domain> <class…>
//       write a first draft of a domain in the hand-written format (native, built-in script,
//       types, acceptance, member list)
//
// scaffold is "generate once, then it is hand-written": it only writes new files, refuses if a file
// already exists, and never overwrites. Classes never bound are written in full; classes already
// written by hand only get the members they lack. When done it lists what a person still has to do
// (events, methods whose ownership it cannot determine, one line in each entry point).
//
// Without framework names, extract processes the FRAMEWORKS group below: the four the core uses,
// plus those the capability packages use. overrides.json holds the hand-written conventions the
// draft needs to know (which types the hand-written side already converts, which class implements
// which protocol, which members were decided not to bind); both report and scaffold read it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractFramework } from './extract.mjs';
import { readHandwritten } from './handwritten.mjs';
import { compare, coverage } from './compare.mjs';
import { generate } from './generate.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const OUT = path.join(REPO, 'ios', 'build', 'bindgen');
// The lowest iOS version we support. Members marked in headers as available only on later versions
// are left out of the draft
const DEPLOYMENT_TARGET = '26.0';
const FRAMEWORKS = ['Foundation', 'CoreGraphics', 'QuartzCore', 'UIKit',
                    'LocalAuthentication', 'AppTrackingTransparency', 'AdSupport', 'Photos', 'PhotosUI',
                    'CoreLocation', 'Contacts', 'ContactsUI', 'UserNotifications'];

const [command, ...rest] = process.argv.slice(2);
if (command === 'extract') await runExtract(rest.length > 0 ? rest : FRAMEWORKS);
else if (command === 'report') runReport();
else if (command === 'scaffold') runScaffold(rest);
else {
  console.error('usage: bindgen.mjs extract [framework...] | report | scaffold <domain> <class...> [--force]');
  process.exit(2);
}

async function runExtract(frameworks) {
  fs.mkdirSync(OUT, { recursive: true });
  for (const framework of frameworks) {
    const started = Date.now();
    const api = await extractFramework(framework);
    fs.writeFileSync(path.join(OUT, framework + '.json'), JSON.stringify(api, null, 1) + '\n');
    console.log(framework.padEnd(26) + ' classes ' + String(api.classes.length).padStart(4) +
                '  protocols ' + String(api.protocols.length).padStart(4) + '  enums ' + String(api.enums.length).padStart(4) +
                '  C functions ' + String(api.functions.length).padStart(5) + '   ' + ((Date.now() - started) / 1000).toFixed(1) + ' s');
  }
}

// The hand-written type definitions: the core's and each capability package's
function handwrittenFiles() {
  const typesDir = path.join(REPO, 'packages', 'types', 'ios');
  const files = fs.readdirSync(typesDir).filter((f) => f.endsWith('.d.ts'))
    .map((f) => path.join(typesDir, f));
  for (const pkg of fs.readdirSync(path.join(REPO, 'packages'))) {
    const file = path.join(REPO, 'packages', pkg, 'index.d.ts');
    if (pkg !== 'types' && pkg !== 'ios' && fs.existsSync(file)) files.push(file);
  }
  return files;
}

function runScaffold(args) {
  const force = args.includes('--force');
  const [domain, ...classes] = args.filter((a) => !a.startsWith('--'));
  if (!domain || classes.length === 0) {
    console.error('usage: bindgen.mjs scaffold <domain> <class...> [--force]\nexample: bindgen.mjs scaffold refresh-control UIRefreshControl');
    process.exit(2);
  }
  if (!fs.existsSync(OUT)) { console.error('no extraction results yet; run extract first'); process.exit(1); }
  const apis = fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')));
  const owner = apis.find((a) => a.classes.some((c) => c.name === classes[0]));
  if (!owner) { console.error(classes[0] + ': not in any extracted framework. Run extract on the framework that has it first'); process.exit(1); }
  // Classes and protocols come from their own framework; enums, structs and aliases from every
  // framework must be recognized (UIKit properties use Foundation's NSTextAlignment)
  const api = { ...owner, enums: [...owner.enums], structs: [...owner.structs], typedStrings: [...owner.typedStrings],
                typedefs: { ...owner.typedefs } };
  for (const other of apis) {
    if (other === owner) continue;
    api.enums.push(...other.enums.filter((e) => e.name && !api.enums.some((x) => x.name === e.name)));
    api.structs.push(...other.structs);
    api.typedStrings.push(...other.typedStrings);
    for (const [name, actual] of Object.entries(other.typedefs || {})) if (!(name in api.typedefs)) api.typedefs[name] = actual;
  }
  const here = path.join(REPO, 'ios', 'scripts', 'bindgen');
  const overrides = JSON.parse(fs.readFileSync(path.join(here, 'overrides.json'), 'utf8'));
  const hand = readHandwritten(handwrittenFiles());

  // Built-in scripts run in the order of the numbers in their file names. Whatever file defines the
  // hand-written classes this domain uses (those getting members added, and superclasses to inherit
  // from), it must come after that file
  const partsDir = path.join(REPO, 'ios', 'Runtime', 'Builtin', 'parts');
  const definedIn = new Map();
  for (const file of fs.readdirSync(partsDir)) {
    for (const [, name] of fs.readFileSync(path.join(partsDir, file), 'utf8').matchAll(/defineNativeClass\('(\w+)'/g)) {
      definedIn.set(name, Number(file.slice(0, 2)));
    }
  }
  const needs = classes.flatMap((name) => {
    const cls = owner.classes.find((c) => c.name === name);
    return [name, cls ? cls.super : null];
  }).filter((name) => name && hand.classes.has(name));
  const partPrefix = String(Math.max(50, ...needs.map((name) => (definedIn.get(name) || 0) + 1))).padStart(2, '0');

  const { files, report } = generate({ api, domain, partPrefix, classes, hand, deploymentTarget: DEPLOYMENT_TARGET, overrides });
  const existing = Object.keys(files).filter((relative) => fs.existsSync(path.join(REPO, relative)));
  if (existing.length > 0 && !force) {
    console.error('These files already exist:\n  ' + existing.join('\n  ') +
                  '\nThe draft is written only once; after that those files are handwritten, so they are not overwritten. ' +
                  'To add members to an existing domain, edit its files directly; to really rewrite them, add --force (hand edits will be lost).');
    process.exit(1);
  }
  for (const [relative, text] of Object.entries(files)) {
    fs.writeFileSync(path.join(REPO, relative), text);
    console.log('wrote  ' + relative);
  }
  for (const entry of report) {
    console.log('\n' + entry.class + (entry.extended ? ' (already handwritten, adding members)' : ' (whole class)') + ': ' + entry.generated.length + ' properties' +
                (entry.generated.length > 0 ? ' (' + entry.generated.join(', ') + ')' : '') +
                ', ' + entry.methods.length + ' methods' + (entry.methods.length > 0 ? ' (' + entry.methods.join(', ') + ')' : ''));
    for (const s of entry.skipped) console.log('  not written: ' + (s.kind === 'method' ? 'method ' : 'property ') + s.name + ': ' + s.reason);
  }
  const pascalName = domain.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join('');
  console.log('\nNext steps, by hand (these files are handwritten now):\n' +
    '  1. packages/types/ios.d.ts: add the line /// <reference path="./ios/' + domain + '.d.ts" />\n' +
    "  2. acceptance/src/main.js: add the line import { step" + pascalName + " } from './steps/" + domain + ".js', and a line in later\n" +
    '  3. Add an entry to the sidebar in docs/.vitepress/config.mjs and to the index in docs/ios/api/README.md; write the English version of the page under docs/en/ios/api/ and add it to docs/en/ios/api/README.md\n' +
    '  4. Of the members listed as "not written" above, write the ones you need into these files by hand: events, methods whose ownership could not be worked out, constructors with parameters\n' +
    '  5. The acceptance step only has read-write round trips for now. Write assertions on default values and real use after measuring them; write the effects in the docs after seeing them\n' +
    '  6. bash ios/scripts/check-api.sh, then verify in both Debug and Release');
}

function runReport() {
  if (!fs.existsSync(OUT)) { console.error('no extraction results yet; run extract first'); process.exit(1); }
  const apis = fs.readdirSync(OUT).filter((f) => f.endsWith('.json')).sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')));
  if (apis.length === 0) { console.error('no extraction results yet; run extract first'); process.exit(1); }
  const files = handwrittenFiles();
  const hand = readHandwritten(files);
  const result = compare(apis, hand);
  const rows = coverage(apis, hand);
  const report = render(result, rows, apis);
  fs.writeFileSync(path.join(OUT, 'report.md'), report);
  console.log(report.split('\n## By class')[0]);
  console.log('Full report: ' + path.join(OUT, 'report.md'));
}

function render(result, rows, apis) {
  const t = result.totals;
  const lines = [];
  const pct = (a, b) => (b === 0 ? '—' : (100 * a / b).toFixed(1) + '%');
  lines.push('# bindgen comparison report', '',
    'SDK: ' + (apis[0].sdk || '') + '. The mechanical rules are in `ios/scripts/bindgen/rules.mjs`; the handwritten side is read from the type definitions.', '',
    '## Size: how much the headers have, how much is bound', '',
    '| Framework | Classes | Bound classes | Properties | Methods | Deprecated or unavailable | Enums | Protocols | C functions |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const r of rows) {
    lines.push('| ' + [r.framework, r.classes, r.bound, r.properties, r.methods, r.deprecated, r.enums, r.protocols, r.functions].join(' | ') + ' |');
  }
  const total = (key) => rows.reduce((n, r) => n + r[key], 0);
  lines.push('| Total | ' + ['classes', 'bound', 'properties', 'methods', 'deprecated', 'enums', 'protocols', 'functions'].map(total).join(' | ') + ' |', '');

  lines.push('## The ' + t.classes + ' bound classes: how far the mechanical rules are from the handwritten side', '',
    '| | Count | |', '| --- | --- | --- |',
    '| Same name and shape | ' + t.same + ' | The mechanical rules get it right directly |',
    '| Same name, different shape | ' + t.different + ' | Read-only differs, or the options keys do not match |',
    '| Only handwritten | ' + t.handOnly + ' | ' + t.renamed + ' of them look renamed, ' + (t.handOnly - t.renamed) + ' have no counterpart in the headers |',
    '| Only in the headers (not bound yet) | ' + t.generatedOnly + ' | Not counting ' + t.constructors + ' constructors and ' + t.skipped + ' deprecated or unavailable |', '',
    'Of the handwritten members, the mechanical rules produce the same name for ' + pct(t.same + t.different, t.same + t.different + t.handOnly) + '.', '',
    result.handClassesNotInHeaders.length + ' handwritten classes are not in the headers of these frameworks (defined by us, or the framework was not extracted): ' +
    result.handClassesNotInHeaders.join(', ') + '.', '');

  lines.push('## Enums', '',
    'Enums matched by name: ' + t.enums + '. Values: ' + t.enumSame + ' the same, ' + t.enumHandOnly +
    ' only handwritten, ' + t.enumGeneratedOnly + ' only in the headers.', '',
    'Enums whose value prefix is not the type name: ' + (result.enums.filter((e) => !e.prefixIsTypeName).map((e) => e.name).join(', ') || 'none') + '.', '',
    'Handwritten string union types with no enum of the same name in the headers: ' + result.handEnumsNotInHeaders.length + '.', '');

  lines.push('## Types: how many the mechanical rules recognize', '',
    '| Framework | Types used by members | Recognized | Ratio | Most common unrecognized |', '| --- | --- | --- | --- | --- |');
  for (const r of rows) {
    const top = [...r.unmapped].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([type, n]) => '`' + type + '` ' + n).join(', ');
    lines.push('| ' + [r.framework, r.typesTotal, r.typesMapped, pct(r.typesMapped, r.typesTotal), top].join(' | ') + ' |');
  }
  lines.push('');

  lines.push('## By class', '');
  for (const c of [...result.classes].sort((a, b) => a.name.localeCompare(b.name))) {
    lines.push('### ' + c.name + ' (' + c.framework + ')', '',
      'Same ' + c.same.length + ', different shape ' + c.different.length + ', only handwritten ' + c.handOnly.length +
      ', not bound yet ' + c.generatedOnly.length + ', constructors ' + c.constructors.length + ', deprecated or unavailable ' + c.skipped.length + '.', '');
    if (c.different.length > 0) {
      lines.push('Different shape: ' + c.different.map((d) => '`' + d.name + '` (' +
        (d.what === 'readonly' ? 'handwritten ' + (d.hand ? 'read-only' : 'writable') + ', headers ' + (d.generated ? 'read-only' : 'writable')
          : d.what === 'options' ? 'handwritten keys ' + d.hand.join('/') + ', headers ' + (d.generated.join('/') || 'none')
            : d.what) + ')').join('; ') + '.', '');
    }
    if (c.handOnly.length > 0) {
      lines.push('Only handwritten: ' + c.handOnly.map((m) => '`' + m.name + '`' + (m.guess ? ' ← `' + m.guess + '`' : '') +
        (m.deprecated ? ' (marked deprecated in the headers)' : '')).join(', ') + '.', '');
    }
    if (c.generatedOnly.length > 0) {
      lines.push('Not bound yet: ' + c.generatedOnly.map((m) => '`' + m.name + '`').join(', ') + '.', '');
    }
  }
  lines.push('## By enum', '');
  for (const e of [...result.enums].sort((a, b) => a.name.localeCompare(b.name))) {
    if (e.handOnly.length === 0 && e.generatedOnly.length === 0) continue;
    lines.push('- `' + e.name + '`: ' + (e.handOnly.length ? 'only handwritten ' + e.handOnly.map((v) => '`' + v + '`').join(' ') + '; ' : '') +
      (e.generatedOnly.length ? 'only in the headers ' + e.generatedOnly.map((v) => '`' + v + '`').join(' ') : ''));
  }
  return lines.join('\n') + '\n';
}
