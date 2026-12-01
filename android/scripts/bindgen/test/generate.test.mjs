// Writing drafts: a domain's files in the hand-written format. Once written they are ordinary
// hand-written files
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractAndroid } from '../extract.mjs';
import { scaffold } from '../generate.mjs';
import { fixture } from './fixture.mjs';

const api = extractAndroid({
  jar: fixture().jar,
  annotations: fixture().annotations,
  apiVersions: fixture().apiVersions,
  packages: ['android.fixture.', 'android.view.'],
});
const emptySurface = { classes: new Map(), java: new Map() };
const opts = { minSdk: 30, parts: ['01-bridge.js', '10-view.js', '43-web.js'], exists: () => false, reserved: new Set() };

const run = (classes, extra = {}) => scaffold(api, { domain: 'gadget', classes, surface: emptySurface, ...opts, ...extra });

test('writes four files: the native domain, the built-in script, the acceptance step, and the notes for the developer', () => {
  const out = run(['android.fixture.Gadget']);
  assert.deepEqual(Object.keys(out.files).sort(), [
    'acceptance-android/src/steps/gadget.js',
    'android/build/bindgen/gadget.md',
    'android/runtime/src/main/builtin/parts/44-gadget.js',
    'android/runtime/src/main/kotlin/nacre/runtime/GadgetDomain.kt',
  ]);
});

test('native: registered classes, enum tables, read and write branches, methods', () => {
  const kt = run(['android.fixture.Gadget']).files['android/runtime/src/main/kotlin/nacre/runtime/GadgetDomain.kt'];
  assert.match(kt, /internal class GadgetDomain\(host: DomainHost\) : Domain\(host\)/);
  assert.match(kt, /import android\.fixture\.Gadget\n/);
  assert.match(kt, /Gadget::class\.java to "Gadget"/);
  assert.match(kt, /"horizontal" to Gadget\.HORIZONTAL/);
  assert.match(kt, /"gadgetOrientation" to gadgetOrientation/);
  assert.match(kt, /"orientation" -> target\.setOrientation\(gadgetOrientation\.forProperty\(name, value\)\)/);
  assert.match(kt, /"isEnabled" -> target\.setEnabled\(bool\(value, name\)\)/);
  assert.match(kt, /"isEnabled" -> target\.isEnabled\(\)\.toString\(\)/);
  assert.match(kt, /"label" -> target\.setLabel\(textOrNull\(value, name\)\)/);
  assert.match(kt, /"progress" -> target\.getProgress\(\)\.toString\(\)/);
  assert.match(kt, /"reset" -> \{ target\.reset\(\); "null" \}/);
  // Bitmask: one name per bit; arrays for both reading and writing
  assert.match(kt, /"top" to Gadget\.EDGE_TOP/);
  // Possibly-null return values are checked for null first; long uses the long conversion
  assert.match(kt, /"fallback" -> jsonText\(target\.getFallback\(\)\?\.let \{ gadgetMode\.name\(it\) \}\)/);
  assert.match(kt, /"duration" -> target\.setDuration\(long\(value, name\)\)/);
  assert.match(kt, /"strict" -> jsonText\(target\.getStrict\(\)\?\.let \{ gadgetMode\.name\(it\) \}\)/);
  assert.match(kt, /private fun long\(v: Any\?, what: String\): Long/);
  // Only in newer versions: on older systems it says truthfully that it is absent
  assert.match(kt, /Build\.VERSION\.SDK_INT < 33/);
});

test('built-in script: a class that is not a view crosses the bridge directly in getters and setters', () => {
  const js = run(['android.fixture.Gadget']).files['android/runtime/src/main/builtin/parts/44-gadget.js'];
  assert.match(js, /^\/\/ /, 'starts with a description');
  assert.match(js, /\(function \(ctx\) \{\n  'use strict';/);
  assert.match(js, /class Gadget extends EventTarget/);
  assert.match(js, /defineNativeClass\('Gadget', Gadget\)/);
  assert.match(js, /get orientation\(\) \{ return nativeGet\(this, 'orientation'\); \}/);
  // A misspelled name logs a warning and the value stays the same: IGNORE is not handed to native
  assert.match(js, /set orientation\(v\) \{\n\s*const value = enumProperty\('gadgetOrientation', v, 'orientation'\);\n\s*if \(value !== IGNORE\) nativeSet\(this, 'orientation', value\);/);
  assert.match(js, /set alpha\(v\) \{[^}]*RangeError/);
  assert.match(js, /canScroll\(direction\) \{/);
  assert.match(js, /enumArgument\('gadgetEdges', direction, 'canScroll'\)/);
  assert.match(js, /static create\(size\)/);
});

test('native: enum constants in another class import that class', () => {
  const kt = run(['android.fixture.Knob'], { domain: 'knob' }).files['android/runtime/src/main/kotlin/nacre/runtime/KnobDomain.kt'];
  assert.match(kt, /import android\.fixture\.Gadget\n/);
  assert.match(kt, /"horizontal" to Gadget\.HORIZONTAL/);
  assert.match(kt, /"fitCenter" to Gadget\.Mode\.FIT_CENTER/);
});

test('built-in script: view properties are registered as state; initial and units are left to the developer', () => {
  const js = run(['android.fixture.Knob'], { domain: 'knob' }).files['android/runtime/src/main/builtin/parts/44-knob.js'];
  assert.match(js, /class Knob extends View/);
  assert.match(js, /defineViewState\(Knob, 'style', \{/);
  assert.match(js, /convert: \(v, what\) => enumProperty\('knobStyle', v, what\)/);
  assert.match(js, /defineViewState\(Knob, 'ringColor', \{[\s\S]*?convert: colorState,[\s\S]*?parseColor\(value\)/);
  assert.match(js, /defineViewState\(Knob, 'title', \{[\s\S]*?convert: \(v\) => toText\(v\)/);
  assert.match(js, /TODO.*default value/);
  assert.match(js, /TODO.*unit/);
  // Read-only members are layout values: null while free
  assert.match(js, /get isSpinning\(\) \{[\s\S]*?attachedNative\(this\)[\s\S]*?null/);
  // Methods are actions: throw while free
  assert.match(js, /spin\(clockwise\) \{[\s\S]*?requireAttached\(this, 'spin'\)/);
});

test('acceptance: a read-write round trip for each writable property; a wrong enum name warns and keeps the value', () => {
  const step = run(['android.fixture.Knob'], { domain: 'knob' }).files['acceptance-android/src/steps/knob.js'];
  assert.match(step, /export async function stepKnob\(ctx\)/);
  assert.match(step, /k\.style = 'raised';\n  assert\('Knob：style 写了读回来', k\.style, 'raised'\);/);
  assert.match(step, /ringColor/);
});

test('notes for the developer: members not written and why, one line per entry point', () => {
  const out = run(['android.fixture.Gadget']);
  const md = out.files['android/build/bindgen/gadget.md'];
  assert.match(md, /scrollTo.*Overloaded/);
  assert.match(md, /setOnTapListener.*event/);
  assert.match(md, /child.*Object type/);
  assert.match(md, /Domains\.kt/);
  assert.match(md, /acceptance-android\/src\/main\.js/);
  assert.ok(out.todo.length > 0);
  assert.ok(out.todo.some((t) => t.member === 'constructor'), 'Gadget(int): a constructor that takes parameters is left to the developer');
  const knob = run(['android.fixture.Knob'], { domain: 'knob' });
  assert.ok(!knob.todo.some((t) => t.member === 'constructor'), 'views take no arguments to new, so Knob(int) is not left to the developer');
});

test('refuses when a file already exists instead of overwriting it', () => {
  assert.throws(() => run(['android.fixture.Gadget'], { exists: (p) => p.endsWith('GadgetDomain.kt') }), /GadgetDomain\.kt/);
});

test('an already handwritten class: only the members it lacks are written, attached to the existing class', () => {
  const surface = {
    classes: new Map([['Gadget', { native: true, parent: null, members: new Set(['orientation', 'isEnabled']), statics: new Set() }]]),
    java: new Map([['Gadget', 'android.fixture.Gadget']]),
  };
  const out = scaffold(api, { domain: 'gadget-more', classes: ['android.fixture.Gadget'], surface, ...opts });
  const js = out.files['android/runtime/src/main/builtin/parts/44-gadget-more.js'];
  assert.doesNotMatch(js, /class Gadget/);
  assert.doesNotMatch(js, /'orientation'/);
  assert.match(js, /const \{ Gadget \} = globalThis;/);
  assert.match(js, /Object\.defineProperty\(Gadget\.prototype, 'tint'/);
  assert.doesNotMatch(out.files['android/runtime/src/main/kotlin/nacre/runtime/GadgetMoreDomain.kt'], /"orientation"/);
});

test('a class not in the extracted API is reported', () => {
  assert.throws(() => run(['android.fixture.Nope']), /android\.fixture\.Nope/);
});

test('the generated built-in script and acceptance step pass a syntax check', async () => {
  const vm = await import('node:vm');
  for (const [domain, cls] of [['gadget', 'android.fixture.Gadget'], ['knob', 'android.fixture.Knob']]) {
    const out = run([cls], { domain });
    for (const [p, text] of Object.entries(out.files)) {
      if (p.endsWith('.js') && p.includes('/parts/')) assert.doesNotThrow(() => new vm.Script(text), p);
      if (p.includes('/steps/')) assert.doesNotThrow(() => new vm.Script(text.replace(/^export /m, '')), p);
    }
  }
  const surface = {
    classes: new Map([['Gadget', { native: true, parent: null, members: new Set(['orientation']), statics: new Set() }]]),
    java: new Map([['Gadget', 'android.fixture.Gadget']]),
  };
  const more = scaffold(api, { domain: 'gadget-more', classes: ['android.fixture.Gadget'], surface, ...opts });
  assert.doesNotThrow(() => new vm.Script(more.files['android/runtime/src/main/builtin/parts/44-gadget-more.js']));
});
