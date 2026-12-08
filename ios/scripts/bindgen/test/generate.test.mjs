// Generator cases: for one class in the list, what native code, built-in script and type
// definitions are generated. It generates the same three things as hand-written code, so what is
// checked is "how it should be written by the hand-written conventions".
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { before, test } from 'node:test';
import { extract } from '../extract.mjs';
import { generate } from '../generate.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const HEADER = path.join(DIR, 'fixtures', 'Sample.h');
// The hand-written side: SampleItem and NSObject are already bound, and the enum type SampleMode is
// already declared
const HAND = { classes: new Map([['NSObject', {}], ['SampleItem', {}]]),
               enums: new Map([['SampleMode', ['automatic', 'urlOnly']]]) };
// Supplementary table: types the hand-written side already converts itself; generated code uses
// them instead of building another table
const OVERRIDES = {
  types: { SampleState: { ts: 'readonly SampleStateName[]', fromNames: 'SampleStateArgFromNames',
                          names: 'NamesForSampleStateArg' } },
  // Object-taking methods whose verb does not tell how to record ownership are spelled out here
  methods: { SampleWell: { 'insertPart:atIndex:': { owns: 'add', group: 'parts', why: 'test case: no remove that takes an object to pair with it' } } },
};
let api;
let out;
let ext;
before(async () => {
  api = await extract({ framework: 'Sample', source: HEADER, owns: (file) => file === HEADER });
  out = generate({ api, domain: 'gen-sample', classes: ['SampleWell'], hand: HAND, deploymentTarget: '26.0', overrides: OVERRIDES });
  // For the group that adds members to already-bound classes: SampleView is partly hand-written
  // (HAND_VIEW below)
  ext = generate({ api, domain: 'gen-sample', classes: ['SampleView'], hand: HAND_VIEW, deploymentTarget: '26.0' });
});
const line = (text, needle) => text.split('\n').find((l) => l.includes(needle)) || '';

test('file names: the three runtime files, plus the acceptance assertions and the member list', () => {
  assert.deepEqual(Object.keys(out.files).sort(),
    ['acceptance/src/steps/gen-sample.js', 'docs/ios/api/gen-sample.md',
     'ios/Runtime/Bridge/NacreGenSample.mm', 'ios/Runtime/Builtin/parts/50-gen-sample.js',
     'packages/types/ios/gen-sample.d.ts']);
  // Generated once, ordinary hand-written files after that: that is what the file header says, not
  // "do not edit by hand"
  for (const [file, text] of Object.entries(out.files)) {
    assert.match(text.split('\n').slice(0, 4).join('\n'), file.startsWith('docs/ios/api/') ? /初稿是 bindgen 生成的/ : /First drafted by bindgen/);
    assert.doesNotMatch(text, /不要手改|do not edit/i);
  }
});

test('names follow the domain: file names, native function names, enum table names, the domain name', () => {
  const made = generate({ api, domain: 'color-well', classes: ['SampleWell'], hand: HAND, deploymentTarget: '26.0',
                          overrides: OVERRIDES, partPrefix: '51' });
  assert.deepEqual(Object.keys(made.files).sort(),
    ['acceptance/src/steps/color-well.js', 'docs/ios/api/color-well.md', 'ios/Runtime/Bridge/NacreColorWell.mm',
     'ios/Runtime/Builtin/parts/51-color-well.js', 'packages/types/ios/color-well.d.ts']);
  const mm = made.files['ios/Runtime/Bridge/NacreColorWell.mm'];
  assert.match(mm, /static id ReadColorWellProperty\(/);
  // Enum table functions are not static, so when two domains use the same enum the names must not
  // clash; hence the domain's name
  assert.match(mm, /NACRE_ENUM_MAP\(ColorWellSampleMode, SampleMode,/);
  assert.match(mm, /d\.name = "color-well";/);
  assert.match(mm, /@implementation NacreColorWellDomain/);
  assert.match(made.files['acceptance/src/steps/color-well.js'], /export function stepColorWell\(ctx\)/);
  assert.throws(() => generate({ api, domain: 'Color Well', classes: ['SampleWell'], hand: HAND, deploymentTarget: '26.0' }),
                /domain name/);
});

test('which properties were generated, which were not, and why', () => {
  const report = out.report.find((r) => r.class === 'SampleWell');
  assert.deepEqual(report.generated,
    ['isEnabled', 'radius', 'ratio', 'count', 'title', 'name', 'mode', 'kind', 'tint',
     'edges', 'origin', 'item', 'owner', 'currentItem', 'templateItem', 'anchor']);
  assert.deepEqual(report.skipped.filter((s) => s.kind === 'property').map((s) => [s.name, s.reason]), [
    ['panel', 'its class SampleView is not bound yet'],
    ['futureValue', 'needs iOS 99.0'], ['oldValue', 'deprecated'], ['state', 'the overrides do not say how to read this type'],
    ['range', 'struct SampleRange has no class in JS']]);
});

// ---------------------------------------------------------------- object properties
//
// Properties whose value is another native object. Ownership follows the header: strong, copy and
// read-only properties with nothing written record an ownership edge (the owner's wrapper on the JS
// side keeps the value's wrapper alive); weak ones do not, they are back edges, and the other end
// is already covered by an edge upstream. The property's class must exist in JS (hand-written, or
// also in the list), otherwise there is no class to wrap what is read back.

test('object properties in the built-in script: strong / copy / read-only record ownership, weak does not', () => {
  const js = out.files['ios/Runtime/Builtin/parts/50-gen-sample.js'];
  assert.equal(line(js, 'get item()'), "    get item() { requireNative(this, 'item'); return nativeGetOwned(this, 'item'); }");
  assert.equal(line(js, 'set item('), "    set item(value) { requireNative(this, 'item'); nativeSetOwned(this, 'item', value); }");
  assert.match(line(js, 'get templateItem()'), /nativeGetOwned\(this, 'templateItem'\)/);
  assert.match(line(js, 'set templateItem('), /nativeSetOwned\(this, 'templateItem', value\)/);
  assert.match(line(js, 'get currentItem()'), /nativeGetOwned\(this, 'currentItem'\)/);
  assert.equal(line(js, 'set currentItem('), '', 'read-only, so no setter');
  assert.equal(line(js, 'get owner()'), "    get owner() { requireNative(this, 'owner'); return nativeGetObject(this, 'owner'); }");
  assert.equal(line(js, 'set owner('), "    set owner(value) { requireNative(this, 'owner'); nativeSetObject(this, 'owner', value); }");
});

test('object properties in native code: use the object channel and check the class on write', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.match(mm, /if \(name == "item"\) return \{NacreKeep\(o\.item\), "SampleItem"\};/);
  assert.match(mm, /if \(name == "currentItem"\) return \{NacreKeep\(o\.currentItem\), "SampleItem"\};/);
  assert.match(mm, /if \(name == "item"\) \{\n\s+if \(GenSampleObject\(value, SampleItem\.class, "SampleItem", true, name, error\)\) o\.item = value;\n\s+return true;/);
  // Marked non-nullable in the header, so writing null must be rejected
  assert.match(mm, /if \(GenSampleObject\(value, SampleItem\.class, "SampleItem", false, name, error\)\) o\.templateItem = value;/);
  const write = mm.slice(mm.indexOf('WriteGenSampleObjectProperty'), mm.indexOf('CallGenSampleMethod'));
  assert.doesNotMatch(write, /"currentItem"/);
});

test('object properties in the type definitions', () => {
  const dts = out.files['packages/types/ios/gen-sample.d.ts'];
  assert.match(dts, /^  item: SampleItem \| null;$/m);
  assert.match(dts, /^  owner: SampleItem \| null;$/m);
  assert.match(dts, /^  readonly currentItem: SampleItem;$/m);
  assert.match(dts, /^  templateItem: SampleItem;$/m);
});

// ---------------------------------------------------------------- methods
//
// Only instance methods whose parameters and return value are all simple types (boolean, number,
// string, enum) are generated. Written by the established rules: the first part of the selector is
// the method name, the first parameter is positional, the remaining parts are options keys. The
// animated key may be omitted (all 25 hand-written cases do this); other keys are required.

test('which methods were generated, which were not, and why', () => {
  const report = out.report.find((r) => r.class === 'SampleWell');
  assert.deepEqual(report.methods,
    ['reset', 'setEnabled', 'setRadius', 'radiusForSegmentAtIndex', 'isEnabledForSegmentAtIndex',
     'titleForSegmentAtIndex', 'setTitle', 'modeForKind', 'ratioForCount',
     'applyRadius', 'edgesForCount', 'setLabel',
     'setIcon', 'iconForState', 'setBadge', 'badgeForSegmentAtIndex', 'addChild', 'removeChild',
     'containsChild', 'removeOrphan', 'childAtIndex', 'insertPart',
     'moveTo', 'pointForCount', 'convertPoint']);
  assert.deepEqual(report.skipped.filter((s) => s.kind === 'method').map((s) => [s.name, s.reason]), [
    ['attachItem', 'takes an object, and how to record ownership cannot be worked out (add it to the overrides)'],
    ['insertExtra', 'takes an object, and how to record ownership cannot be worked out (add it to the overrides)'],
    ['panelAtIndex', 'the returned class SampleView is not bound yet'], ['fillWithColor', 'color'],
    ['loadWithCompletionHandler', 'callback'],
    ['insertTitle', 'several selectors share this name'],
    ['radius', 'same name as a property'], ['wellCount', 'class method'], ['oldReset', 'deprecated'],
    ['futureReset', 'needs iOS 99.0'],
    // Names like did… / will… / …DidChange are notifications the system calls; draw… must
    // be called inside a drawing context
    ['didMoveToParent', 'a notification for subclasses to override; native classes are not subclassed'], ['willRemoveChild', 'a notification for subclasses to override; native classes are not subclassed'],
    ['titleDidChange', 'a notification for subclasses to override; native classes are not subclassed'], ['drawContentInRect', 'must be called inside a drawing context, which JS does not have']]);
});

test('methods in the built-in script: positional argument, options, conversion', () => {
  const js = out.files['ios/Runtime/Builtin/parts/50-gen-sample.js'];
  const body = (name) => {
    const from = js.indexOf('\n    ' + name + '(');
    return js.slice(from, js.indexOf('\n    }', from) + 6);
  };
  assert.match(body('reset'), /reset\(\) \{\n\s+nativeCall\(this, 'reset', \[\]\);/);
  // animated may be omitted; omitted means false
  assert.match(body('setEnabled'), /setEnabled\(enabled, options\) \{/);
  assert.match(body('setEnabled'), /const o = options == null \? \{\} : options;/);
  assert.match(body('setEnabled'), /nativeCall\(this, 'setEnabled:animated:', \[toBoolean\(enabled\), toBoolean\(o\.animated\)\]\);/);
  // Other keys are required; missing ones throw
  assert.match(body('setRadius'), /if \(!has\(o, 'forSegmentAtIndex'\)\) throw new TypeError\('setRadius needs \{ forSegmentAtIndex \}'\);/);
  assert.match(body('setRadius'), /nativeCall\(this, 'setRadius:forSegmentAtIndex:', \[toNumber\(radius, 'setRadius'\), toInteger\(o\.forSegmentAtIndex, 'forSegmentAtIndex'\)\]\);/);
  // return when there is a return value
  assert.match(body('radiusForSegmentAtIndex'), /return nativeCall\(this, 'radiusForSegmentAtIndex:', \[toInteger\(index, 'radiusForSegmentAtIndex'\)\]\);/);
  assert.match(body('setTitle'), /\[toTextOrNull\(title\), toInteger\(o\.forSegmentAtIndex, 'forSegmentAtIndex'\)\]/);
  // Enums are handed to native as is
  assert.match(body('modeForKind'), /return nativeCall\(this, 'modeForKind:', \[kind\]\);/);
});

test('methods in native code: take arguments, call, write the result as JSON', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.match(mm, /static bool CallGenSampleMethod\(id object, NSString\* sel, const NacreArgs& args,\n\s+std::string\* out, std::string\* error\) \{/);
  assert.match(mm, /if \(\[sel isEqualToString:@"reset"\]\) \{\n\s+\[o reset\];\n\s+\*out = "null";\n\s+return true;/);
  assert.match(mm, /BOOL a0 = NACRE_BOOL\(args\.value\(0\), @"setEnabled"\);\n\s+BOOL a1 = NACRE_BOOL\(args\.value\(1\), @"animated"\);\n\s+\[o setEnabled:a0 animated:a1\];/);
  assert.match(mm, /CGFloat a0 = NACRE_NUM\(args\.value\(0\), @"setRadius"\);\n\s+NSUInteger a1 = \(NSUInteger\)NACRE_INT\(args\.value\(1\), @"forSegmentAtIndex"\);/);
  assert.match(mm, /\*out = EncodeJSON\(@\(\[o radiusForSegmentAtIndex:a0\]\)\);/);
  assert.match(mm, /\*out = EncodeJSON\(@\(\(double\)\[o ratioForCount:a0\]\)\);/);
  assert.match(mm, /\*out = EncodeJSON\(\[o titleForSegmentAtIndex:a0\]\);/);
  assert.match(mm, /if \(!GenSampleText\(args\.value\(0\), @"setTitle", true, &a0, error\)\) return true;/);
  // Wrong enum argument: the error lists the valid values. In a method position this throws
  // TypeError, not a warning
  assert.match(mm, /SampleKind a0;\n\s+if \(!GenSampleSampleKindFromName\(args\.value\(0\), &a0\)\) \{\n\s+\*error = EnumError\(@"modeForKind", args\.value\(0\), NamesForGenSampleSampleKind\(\)\);\n\s+return true;/);
  assert.match(mm, /\*out = EncodeJSON\(NameForGenSampleSampleMode\(\[o modeForKind:a0\]\)\);/);
  assert.match(mm, /d\.call = nacre_bridge::CallGenSampleMethod;/);
});

test('methods in the type definitions', () => {
  const dts = out.files['packages/types/ios/gen-sample.d.ts'];
  assert.match(dts, /^  reset\(\): void;$/m);
  assert.match(dts, /^  setEnabled\(enabled: boolean, options\?: \{ animated\?: boolean \}\): void;$/m);
  assert.match(dts, /^  setRadius\(radius: number, options: \{ forSegmentAtIndex: number \}\): void;$/m);
  assert.match(dts, /^  radiusForSegmentAtIndex\(index: number\): number;$/m);
  assert.match(dts, /^  isEnabledForSegmentAtIndex\(index: number\): boolean;$/m);
  assert.match(dts, /^  titleForSegmentAtIndex\(index: number\): string \| null;$/m);
  assert.match(dts, /^  setTitle\(title: string \| null, options: \{ forSegmentAtIndex: number \}\): void;$/m);
  assert.match(dts, /^  modeForKind\(kind: SampleKind\): SampleMode;$/m);
});

test('native: read', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.match(mm, /static id ReadGenSampleProperty\(id object, NSString\* key\) \{/);
  assert.match(mm, /if \(\[object isKindOfClass:SampleWell\.class\]\) \{\n    SampleWell\* o = \(SampleWell\*\)object;/);
  assert.match(mm, /if \(\[key isEqualToString:@"isEnabled"\]\) return @\(o\.isEnabled\);/);
  assert.match(mm, /if \(\[key isEqualToString:@"radius"\]\) return @\(o\.radius\);/);
  // float is converted to double first, same as the hand-written UISlider.value
  assert.match(mm, /if \(\[key isEqualToString:@"ratio"\]\) return @\(\(double\)o\.ratio\);/);
  // A nullable string with no value reads as null, not "unknown name"
  assert.match(mm, /if \(\[key isEqualToString:@"title"\]\) return o\.title \?: NSNull\.null;/);
  assert.match(mm, /if \(\[key isEqualToString:@"name"\]\) return o\.name \?: @"";/);
  assert.match(mm, /if \(\[key isEqualToString:@"mode"\]\) return NameForGenSampleSampleMode\(o\.mode\) \?: NSNull\.null;/);
});

test('native: write. Read-only properties have no write branch', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.match(mm, /if \(\[key isEqualToString:@"isEnabled"\]\) \{ o\.enabled = NACRE_BOOL\(value, key\); return YES; \}/);
  assert.match(mm, /if \(\[key isEqualToString:@"radius"\]\) \{ o\.radius = NACRE_NUM\(value, key\); return YES; \}/);
  assert.match(mm, /if \(\[key isEqualToString:@"ratio"\]\) \{ o\.ratio = \(float\)NACRE_NUM\(value, key\); return YES; \}/);
  assert.match(mm, /if \(\[key isEqualToString:@"count"\]\) \{ o\.count = NACRE_INT\(value, key\); return YES; \}/);
  assert.match(mm, /if \(GenSampleText\(value, key, true, &text, error\)\) o\.title = text;/);
  assert.match(mm, /if \(GenSampleText\(value, key, false, &text, error\)\) o\.name = text;/);
  assert.match(mm, /if \(!GenSampleSampleModeFromName\(value, &v\)\) \{\n\s+\*error = EnumError\(key, value, NamesForGenSampleSampleMode\(\)\);/);
  const write = mm.slice(mm.indexOf('WriteGenSampleProperty'), mm.indexOf('ReadGenSampleObjectProperty'));
  assert.doesNotMatch(write, /@"kind"/);
});

test('native: enum tables. Deprecated values and aliases are left out', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.match(mm, /NACRE_ENUM_MAP\(GenSampleSampleMode, SampleMode,\n\s+@"automatic": @\(SampleModeAutomatic\),\n\s+@"urlOnly": @\(SampleModeURLOnly\)\)/);
  assert.match(mm, /NACRE_ENUM_MAP\(GenSampleSampleKind, SampleKind,\n\s+@"new": @\(SampleKindNew\),\n\s+@"last": @\(SampleKindLast\)\)/);
});

test('native: colors use the object channel; construction and registration', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.match(mm, /if \(name == "tint"\) return \{NacreKeep\(o\.tint\), "UIColor"\};/);
  assert.match(mm, /if \(name == "tint"\) \{\n\s+if \(GenSampleObject\(value, UIColor\.class, "UIColor", true, name, error\)\) o\.tint = value;\n\s+return true;/);
  assert.match(mm, /if \(className == "SampleWell"\) \{\n\s+\*out = \{NacreKeep\(\[\[SampleWell alloc\] init\]\), className\};/);
  assert.match(mm, /d\.name = "gen-sample";/);
  assert.match(mm, /d\.classes = \{SampleWell\.class\};/);
  for (const channel of ['read', 'write', 'readObject', 'writeObject', 'construct']) {
    assert.match(mm, new RegExp('d\\.' + channel + ' = nacre_bridge::'));
  }
});

test('built-in script: one part, class members indented 4 spaces, conversion per the argument conversion rules', () => {
  const js = out.files['ios/Runtime/Builtin/parts/50-gen-sample.js'];
  assert.match(js, /defineNativeClass\('SampleWell', class SampleWell extends SampleItem \{/);
  assert.match(js, /constructNative\(this, new\.target, 'SampleWell', \[\]\);/);
  assert.equal(line(js, 'get isEnabled()'), "    get isEnabled() { requireNative(this, 'isEnabled'); return nativeGet(this, 'isEnabled'); }");
  assert.equal(line(js, 'set isEnabled('), "    set isEnabled(value) { requireNative(this, 'isEnabled'); nativeSet(this, 'isEnabled', toBoolean(value)); }");
  assert.match(line(js, 'set radius('), /nativeSet\(this, 'radius', toNumber\(value, 'radius'\)\)/);
  assert.match(line(js, 'set count('), /nativeSet\(this, 'count', toInteger\(value, 'count'\)\)/);
  assert.match(line(js, 'set title('), /nativeSet\(this, 'title', toTextOrNull\(value\)\)/);
  assert.match(line(js, 'set name('), /nativeSet\(this, 'name', toText\(value\)\)/);
  // Enums are handed to native as is: on a mistake native lists the valid values; in a property
  // position it is a warning
  assert.match(line(js, 'set mode('), /nativeSet\(this, 'mode', value\)/);
  assert.equal(line(js, 'set kind('), '', 'a read-only property has no setter');
  assert.match(js, /get tint\(\) \{\n\s+requireNative\(this, 'tint'\);\n\s+return colorString\(nativeGetOwned\(this, 'tint'\)\);/);
  assert.match(js, /const color = colorArg\(value, 'tint'\);\n\s+if \(color === undefined\) return;\n\s+nativeSetOwned\(this, 'tint', color\);/);
});

test('built-in script: the syntax is valid and every helper taken from ctx is used', () => {
  const js = out.files['ios/Runtime/Builtin/parts/50-gen-sample.js'];
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-gen-')), 'part.js');
  fs.writeFileSync(file, 'const part = ' + js.trimEnd().replace(/;$/, '') + ';\n');
  execFileSync('node', ['--check', file]);
  const taken = js.match(/const \{([^}]+)\} = ctx;/)[1].split(',').map((s) => s.trim()).filter(Boolean);
  for (const name of taken) {
    assert.ok(js.split(name).length > 2, name + ' is taken from ctx but never used');
  }
  assert.deepEqual(taken, [...taken].sort(), 'the names taken are in alphabetical order');
});

test('type definitions: a new enum type is declared once; ones already handwritten are not declared again', () => {
  const dts = out.files['packages/types/ios/gen-sample.d.ts'];
  assert.match(dts, /^type SampleKind = 'new' \| 'last';$/m);
  assert.doesNotMatch(dts, /^type SampleMode/m);
  assert.match(dts, /^declare class SampleWell extends SampleItem \{$/m);
  assert.match(dts, /^  constructor\(\);$/m);
  assert.match(dts, /^  isEnabled: boolean;$/m);
  assert.match(dts, /^  radius: number;$/m);
  assert.match(dts, /^  title: string \| null;$/m);
  assert.match(dts, /^  name: string;$/m);
  assert.match(dts, /^  mode: SampleMode;$/m);
  assert.match(dts, /^  readonly kind: SampleKind;$/m);
  assert.match(dts, /^  get tint\(\): string \| null;\n  set tint\(value: ColorValue \| null\);$/m);
  const ts = createRequire(path.resolve(DIR, '../../../../acceptance/package.json'))('typescript');
  const parsed = ts.createSourceFile('gen.d.ts', dts, ts.ScriptTarget.Latest, true);
  assert.equal(parsed.parseDiagnostics.length, 0);
});

// ---------------------------------------------------------------- bitmasks
//
// A bitmask is an array of names in JS. The table only holds values that are a single bit: 0 is the
// empty array, not a name; combined bits (All = Top | Left) are not a name either.

test('bitmask tables: only single-bit values', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.match(mm, /NACRE_MASK_MAP\(GenSampleSampleEdge, SampleEdge,\n\s+@"top": @\(SampleEdgeTop\),\n\s+@"left": @\(SampleEdgeLeft\)\)/);
  assert.doesNotMatch(mm, /SampleEdgeNone|SampleEdgeAll/);
});

test('bitmask properties: read as an array of names; two kinds of wrong writes are reported differently', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.match(mm, /if \(\[key isEqualToString:@"edges"\]\) return NamesInGenSampleSampleEdge\(o\.edges\);/);
  // "Unknown name" lists the valid values (a warning in a property position); "not an array" is a
  // different message (throws TypeError)
  assert.match(mm, /SampleEdge v;\n\s+id bad = nil;\n\s+if \(!GenSampleSampleEdgeFromNames\(value, &v, &bad\)\) \{\n\s+\*error = bad != nil \? EnumError\(key, bad, NamesForGenSampleSampleEdge\(\)\)\n\s+: GenSampleNotArray\(key, NamesForGenSampleSampleEdge\(\)\);/);
  const js = out.files['ios/Runtime/Builtin/parts/50-gen-sample.js'];
  assert.equal(line(js, 'set edges('), "    set edges(value) { requireNative(this, 'edges'); nativeSet(this, 'edges', value); }");
  const dts = out.files['packages/types/ios/gen-sample.d.ts'];
  assert.match(dts, /^type SampleEdge = 'top' \| 'left';$/m);
  assert.match(dts, /^  edges: SampleEdge\[\];$/m);
});

test('bitmasks as method parameters and return values', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.match(mm, /SampleEdge a1;\n\s+id bad1 = nil;\n\s+if \(!GenSampleSampleEdgeFromNames\(args\.value\(1\), &a1, &bad1\)\) \{/);
  assert.match(mm, /\[o applyRadius:a0 toEdges:a1\];/);
  assert.match(mm, /\*out = EncodeJSON\(NamesInGenSampleSampleEdge\(\[o edgesForCount:a0\]\)\);/);
  const js = out.files['ios/Runtime/Builtin/parts/50-gen-sample.js'];
  assert.match(js, /nativeCall\(this, 'applyRadius:toEdges:', \[toNumber\(radius, 'applyRadius'\), o\.toEdges\]\);/);
  const dts = out.files['packages/types/ios/gen-sample.d.ts'];
  assert.match(dts, /^  applyRadius\(radius: number, options: \{ toEdges: SampleEdge\[\] \}\): void;$/m);
  assert.match(dts, /^  edgesForCount\(count: number\): SampleEdge\[\];$/m);
});

test('types in the overrides: use the two handwritten functions and their type, without a new table', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.doesNotMatch(mm, /NACRE_MASK_MAP\(GenSampleSampleState/);
  assert.match(mm, /if \(!SampleStateArgFromNames\(args\.value\(1\), &a1, &bad1\)\) \{\n\s+\*error = bad1 != nil \? EnumError\(@"forState", bad1, NamesForSampleStateArg\(\)\)/);
  const dts = out.files['packages/types/ios/gen-sample.d.ts'];
  assert.doesNotMatch(dts, /^type SampleState/m);
  assert.match(dts, /^  setLabel\(label: string \| null, options: \{ forState: readonly SampleStateName\[\] \}\): void;$/m);
});

// ---------------------------------------------------------------- object-taking methods
//
// Methods that hand an object to native need an ownership edge recorded on the JS side. Headers
// don't say whether a method keeps its argument, so they are classified by the verb in the method
// name:
//   set…              record one; setting the same slot again replaces the old one; with a
//                       matching getter both use the same slot
//   add… / insert…  add one to a group when the class has an object-taking remove… to
//                       pair with it
//   remove…           remove from that group when there is a paired add; unpaired ones
//                       record nothing (releases the hold)
//   is / can / contains / index / convert…  record nothing (read-only)
// Anything else is unrecognized and not generated, unless the supplementary table spells it out.

const methodBody = (js, name) => {
  const from = js.indexOf('\n    ' + name + '(');
  return js.slice(from, js.indexOf('\n    }', from) + 6);
};

test('set...: records one ownership edge whose slot includes the other arguments; the paired getter uses the same slot', () => {
  const js = out.files['ios/Runtime/Builtin/parts/50-gen-sample.js'];
  assert.match(methodBody(js, 'setIcon'), /nativeCall\(this, 'setIcon:forState:', \[icon, o\.forState\]\);\n\s+own\(this, 'icon:' \+ keyPart\(o\.forState\), icon\);/);
  assert.match(methodBody(js, 'iconForState'), /return own\(this, 'icon:' \+ keyPart\(state\), nativeCallObject\(this, 'iconForState:', \[state\]\)\);/);
  assert.match(methodBody(js, 'setBadge'), /own\(this, 'badge:' \+ keyPart\(o\.forSegmentAtIndex\), badge\);/);
  assert.match(methodBody(js, 'badgeForSegmentAtIndex'), /return own\(this, 'badge:' \+ keyPart\(index\), nativeCallObject\(this, 'badgeForSegmentAtIndex:', \[toInteger\(index, 'badgeForSegmentAtIndex'\)\]\)\);/);
  // Arrays in the slot are sorted first: ['a', 'b'] and ['b', 'a'] are the same state
  assert.match(js, /const keyPart = \(v\) => \(Array\.isArray\(v\) \? v\.slice\(\)\.sort\(\)\.join\('\|'\) : String\(v\)\);/);
});

test('add... and remove... pair up as a group; queries and unpaired removes record nothing', () => {
  const js = out.files['ios/Runtime/Builtin/parts/50-gen-sample.js'];
  assert.match(methodBody(js, 'addChild'), /nativeCall\(this, 'addChild:', \[child\]\);\n\s+ownOne\(this, 'child', child\);/);
  assert.match(methodBody(js, 'removeChild'), /nativeCall\(this, 'removeChild:', \[child\]\);\n\s+disown\(this, 'child', child\);/);
  assert.match(methodBody(js, 'containsChild'), /return nativeCall\(this, 'containsChild:', \[child\]\);\n    \}/);
  assert.doesNotMatch(methodBody(js, 'containsChild'), /own/);
  assert.doesNotMatch(methodBody(js, 'removeOrphan'), /own/);
  // Ones that record nothing must be marked in the native file with the reason: check-api.sh's
  // ownership check recognizes this line
  const mm = out.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.match(mm, /\/\/ nacre:ownership-exempt containsChild: —— only reads it; doesn't hold it/);
  assert.match(mm, /\/\/ nacre:ownership-exempt removeOrphan: —— releases a hold rather than creating one/);
  assert.doesNotMatch(mm, /ownership-exempt (addChild|removeChild|setIcon)/);
});

test('methods listed in the overrides record ownership as the overrides say', () => {
  const js = out.files['ios/Runtime/Builtin/parts/50-gen-sample.js'];
  assert.match(methodBody(js, 'insertPart'), /nativeCall\(this, 'insertPart:atIndex:', \[part, toInteger\(o\.atIndex, 'atIndex'\)\]\);\n\s+ownOne\(this, 'parts', part\);/);
});

test('methods with objects in native code: object arguments come straight from args.object with a class check; methods returning objects use the other channel', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.match(mm, /id g0 = args\.object\(0\);\n\s+if \(!GenSampleIsObject\(g0, args\.value\(0\), @"setIcon", SampleItem\.class, "SampleItem", true, error\)\) return true;\n\s+SampleItem\* a0 = g0;/);
  assert.match(mm, /if \(!GenSampleIsObject\(g0, args\.value\(0\), @"addChild", SampleItem\.class, "SampleItem", false, error\)\) return true;/);
  assert.match(mm, /static bool CallGenSampleObjectMethod\(id object, NSString\* sel, const NacreArgs& args,\n\s+nacre::NativeObjectRef\* out, std::string\* error\) \{/);
  assert.match(mm, /\*out = \{NacreKeep\(\[o iconForState:a0\]\), "SampleItem"\};/);
  assert.match(mm, /\*out = \{NacreKeep\(\[o childAtIndex:a0\]\), "SampleItem"\};/);
  assert.match(mm, /d\.callObject = nacre_bridge::CallGenSampleObjectMethod;/);
});

test('methods with objects in the type definitions', () => {
  const dts = out.files['packages/types/ios/gen-sample.d.ts'];
  assert.match(dts, /^  setIcon\(icon: SampleItem \| null, options: \{ forState: readonly SampleStateName\[\] \}\): void;$/m);
  assert.match(dts, /^  iconForState\(state: readonly SampleStateName\[\]\): SampleItem \| null;$/m);
  assert.match(dts, /^  addChild\(child: SampleItem\): void;$/m);
  assert.match(dts, /^  containsChild\(child: SampleItem\): boolean;$/m);
  assert.match(dts, /^  childAtIndex\(index: number\): SampleItem \| null;$/m);
});

test('an unknown owns value in the overrides, or none without a reason, throws', () => {
  const bad = (entry) => ({ ...OVERRIDES, methods: { SampleWell: { 'insertPart:atIndex:': entry } } });
  assert.throws(() => generate({ api, domain: 'gen-sample', classes: ['SampleWell'], hand: HAND, deploymentTarget: '26.0', overrides: bad({ owns: 'keep' }) }),
                /insertPart:atIndex:.*owns/);
  assert.throws(() => generate({ api, domain: 'gen-sample', classes: ['SampleWell'], hand: HAND, deploymentTarget: '26.0', overrides: bad({ owns: 'none' }) }),
                /insertPart:atIndex:.*why/);
});

// ---------------------------------------------------------------- structs
//
// Things like CGRect are classes in JS (fields read-only). Reads always return an instance of that
// class; writes accept an instance or a plain object with the same fields. Only the seven structs
// that already have a class in JS can be generated.

test('struct properties: wrapped in the class on read, fields checked on write', () => {
  const js = out.files['ios/Runtime/Builtin/parts/50-gen-sample.js'];
  assert.equal(line(js, 'get origin()'), "    get origin() { requireNative(this, 'origin'); return toPoint(nativeGet(this, 'origin')); }");
  assert.equal(line(js, 'set origin('), "    set origin(value) { requireNative(this, 'origin'); nativeSet(this, 'origin', structArg(value, POINT_FIELDS, 'origin')); }");
  assert.equal(line(js, 'set anchor('), '', 'read-only, so no setter');
  const mm = out.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.match(mm, /if \(\[key isEqualToString:@"origin"\]\) return PointToJSON\(o\.origin\);/);
  assert.match(mm, /if \(\[key isEqualToString:@"origin"\]\) \{ o\.origin = JSONToPoint\(value\); return YES; \}/);
  const dts = out.files['packages/types/ios/gen-sample.d.ts'];
  // Reads give the class itself, writes accept Like: same as the hand-written view.frame
  assert.match(dts, /^  get origin\(\): CGPoint;\n  set origin\(value: CGPointLike\);$/m);
  assert.match(dts, /^  readonly anchor: CGPoint;$/m);
});

test('structs as method parameters and return values', () => {
  const js = out.files['ios/Runtime/Builtin/parts/50-gen-sample.js'];
  assert.match(methodBody(js, 'moveTo'), /nativeCall\(this, 'moveTo:', \[structArg\(point, POINT_FIELDS, 'moveTo'\)\]\);/);
  assert.match(methodBody(js, 'pointForCount'), /return toPoint\(nativeCall\(this, 'pointForCount:', \[toInteger\(count, 'pointForCount'\)\]\)\);/);
  assert.match(methodBody(js, 'convertPoint'), /return toPoint\(nativeCall\(this, 'convertPoint:withScale:', \[structArg\(point, POINT_FIELDS, 'convertPoint'\), toNumber\(o\.withScale, 'withScale'\)\]\)\);/);
  const mm = out.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.match(mm, /CGPoint a0 = JSONToPoint\(args\.value\(0\)\);\n\s+\[o moveTo:a0\];/);
  assert.match(mm, /\*out = EncodeJSON\(PointToJSON\(\[o pointForCount:a0\]\)\);/);
  const dts = out.files['packages/types/ios/gen-sample.d.ts'];
  assert.match(dts, /^  moveTo\(point: CGPointLike\): void;$/m);
  assert.match(dts, /^  pointForCount\(count: number\): CGPoint;$/m);
  assert.match(dts, /^  convertPoint\(point: CGPointLike, options: \{ withScale: number \}\): CGPoint;$/m);
});

// ---------------------------------------------------------------- adding members to already-bound
// classes
//
// If a class in the list is already hand-written, only the members it lacks are added: not a
// character of the hand-written code changes, and a name the hand-written side already has (its
// own, or on its hand-written superclass) is skipped. This is the form the hand-written rich-text
// group already uses: native claims a few more names for the class, JS attaches to the prototype,
// the types use declaration merging.

const members = (properties, methods) => ({
  properties: new Map(properties.map((n) => [n, {}])), methods: new Map(methods.map((n) => [n, {}])) });
// SampleView is partly hand-written; SampleItem and NSObject are hand-written too
const HAND_VIEW = { enums: HAND.enums, classes: new Map([
  ['NSObject', members([], [])], ['SampleItem', members([], [])],
  ['SampleView', { super: 'NSObject', ...members(['isOn', 'mode', 'title', 'width'], ['setOn', 'sizeToFit', 'insertItem']) }]]) };

test('an already bound class: only members missing from the handwritten side are added', () => {
  const report = ext.report.find((r) => r.class === 'SampleView');
  assert.equal(report.extended, true);
  assert.deepEqual(report.generated, ['edges', 'item', 'origin']);
  assert.deepEqual(report.methods, ['itemAtIndex', 'markerCountWithScale']);
  // What the hand-written side already has does not count as "not generated" and is not listed
  assert.deepEqual(report.skipped.map((s) => s.name).filter((n) => ['isOn', 'mode', 'title', 'width', 'setOn', 'sizeToFit', 'insertItem'].includes(n)), []);
});

test('an already bound class: methods with object parameters are not added yet (the ownership check cannot see methods attached to the prototype)', () => {
  const report = ext.report.find((r) => r.class === 'SampleView');
  const why = new Map(report.skipped.map((s) => [s.name, s.reason]));
  assert.equal(why.get('addMarker'), 'adding methods that take objects to an already bound class is not supported yet');
  assert.equal(why.get('removeMarker'), 'adding methods that take objects to an already bound class is not supported yet');
});

test('an already bound class in the built-in script: the class is not redefined; members go on the prototype', () => {
  const js = ext.files['ios/Runtime/Builtin/parts/50-gen-sample.js'];
  assert.doesNotMatch(js, /defineNativeClass\('SampleView'/);
  assert.doesNotMatch(js, /constructNative/);
  // Properties: one Object.defineProperty statement each, with a literal property name
  // (check-api.sh matches by literal)
  assert.match(js, /Object\.defineProperty\(SampleView\.prototype, 'edges', \{\n    configurable: true,\n    enumerable: false,\n    get\(\) \{ requireNative\(this, 'edges'\); return nativeGet\(this, 'edges'\); \},\n    set\(value\) \{ requireNative\(this, 'edges'\); nativeSet\(this, 'edges', value\); \},\n  \}\);/);
  assert.match(js, /Object\.defineProperty\(SampleView\.prototype, 'item', \{[^}]*get\(\) \{ requireNative\(this, 'item'\); return nativeGetOwned\(this, 'item'\); \}/);
  // Methods: attached through a helper that does not contain the text Object.defineProperty, same
  // as hand-written code
  assert.match(js, /const define = \(proto, name, value\) => Object\.defineProperty\(proto, name, \{ configurable: true, enumerable: false, writable: true, value \}\);/);
  assert.match(js, /define\(SampleView\.prototype, 'itemAtIndex', function itemAtIndex\(index\) \{\n    return nativeCallObject\(this, 'itemAtIndex:', \[toInteger\(index, 'itemAtIndex'\)\]\);\n  \}\);/);
});

test('an already bound class in native code: claims only the added names and does not construct', () => {
  const mm = ext.files['ios/Runtime/Bridge/NacreGenSample.mm'];
  assert.match(mm, /d\.classes = \{SampleView\.class\};/);
  assert.match(mm, /if \(\[key isEqualToString:@"edges"\]\) return NamesInGenSampleSampleEdge\(o\.edges\);/);
  assert.doesNotMatch(mm, /@"isOn"|@"title"|@"mode"/);
  assert.doesNotMatch(mm, /Construct/);
});

test('an already bound class in the type definitions: declaration merging, not a second class declaration', () => {
  const dts = ext.files['packages/types/ios/gen-sample.d.ts'];
  assert.doesNotMatch(dts, /declare class SampleView/);
  assert.match(dts, /^interface SampleView \{$/m);
  assert.match(dts, /^  edges: SampleEdge\[\];$/m);
  // item is marked non-nullable in the header
  assert.match(dts, /^  item: SampleItem;$/m);
  assert.match(dts, /^  get origin\(\): CGPoint;\n  set origin\(value: CGPointLike\);$/m);
  assert.match(dts, /^  itemAtIndex\(index: number\): SampleItem \| null;$/m);
});

test('names already on a handwritten superclass are not generated again on the subclass (when the subclass header redeclares them)', () => {
  const hand = { enums: HAND.enums, classes: new Map([
    ['NSObject', members([], [])], ['SampleItem', { super: 'NSObject', ...members(['title', 'radius'], ['reset']) }]]) };
  const made = generate({ api, domain: 'gen-sample', classes: ['SampleWell'], hand, deploymentTarget: '26.0', overrides: OVERRIDES });
  const report = made.report.find((r) => r.class === 'SampleWell');
  assert.equal(report.generated.includes('title'), false);
  assert.equal(report.generated.includes('radius'), false);
  assert.equal(report.methods.includes('reset'), false);
  assert.equal(report.generated.includes('isEnabled'), true);
});

test('overrides: exclude a member; include the members of a protocol', () => {
  const made = generate({ api, domain: 'gen-sample', classes: ['SampleView'], hand: HAND_VIEW, deploymentTarget: '26.0',
                          overrides: { exclude: { SampleView: ['origin'] }, protocols: { SampleView: ['SampleTraits'] } } });
  const report = made.report.find((r) => r.class === 'SampleView');
  assert.deepEqual(report.generated, ['edges', 'item', 'secure', 'traitMode']);
  assert.equal(report.skipped.find((s) => s.name === 'origin').reason, 'excluded in the overrides');
  // Without an entry in the supplementary table, protocol members are not generated: the header
  // doesn't show which optional members this class really implements
  assert.equal(ext.report.find((r) => r.class === 'SampleView').generated.includes('secure'), false);
  assert.throws(() => generate({ api, domain: 'gen-sample', classes: ['SampleView'], hand: HAND_VIEW, deploymentTarget: '26.0',
                                 overrides: { protocols: { SampleView: ['Nope'] } } }), /SampleView.*Nope/);
});

test('acceptance assertions are generated too: each property reads with the right type and reads the same after writing back', () => {
  const step = ext.files['acceptance/src/steps/gen-sample.js'];
  assert.match(step, /export function stepGenSample\(ctx\) \{/);
  assert.match(step, /const o = new SampleView\(\);/);
  assert.match(step, /assert\('SampleView\.edges 读出来是名字的数组', Array\.isArray\(o\.edges\), true\);/);
  assert.match(step, /assert\('SampleView\.origin 读出来是 CGPoint', o\.origin instanceof CGPoint, true\);/);
  assert.match(step, /assert\('SampleView\.item 读出来是 SampleItem', o\.item instanceof SampleItem, true\);/);
  assert.match(step, /o\.edges = before;/);
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-gen-')), 'step.mjs');
  fs.writeFileSync(file, step);
  execFileSync('node', ['--check', file]);
});

test('the member list page is generated too: names and types only', () => {
  const doc = ext.files['docs/ios/api/gen-sample.md'];
  assert.match(doc, /^## SampleView$/m);
  assert.match(doc, /^\| `edges` \| `SampleEdge\[\]` \| 可读可写 \|$/m);
  // Pipes in a table must be escaped, otherwise this cell is split into two
  assert.match(doc, /^\| `itemAtIndex\(index\)` \| 返回 `SampleItem \\\| null` \|/m);
});

test('an existing enum type: the table uses the handwritten names, and throws when the mechanical rules do not match them', () => {
  const bad = { ...HAND, enums: new Map([['SampleMode', ['automatic', 'onlyURL']]]) };
  assert.throws(() => generate({ api, domain: 'gen-sample', classes: ['SampleWell'], hand: bad, deploymentTarget: '26.0' }),
                /SampleMode.*onlyURL/);
});

test('an enum with no definition in the extracted API: skipped as an unrecognized type instead of crashing', () => {
  // That's how enums from other frameworks look: this framework's extraction only has the name
  // (through an alias), not the values
  const well = api.classes.find((c) => c.name === 'SampleWell');
  const foreign = { name: 'foreign', getter: null, type: 'Foreign', nullable: null, readonly: false, ownership: 'assign',
                    static: false, deprecated: false, unavailable: false };
  const api2 = { ...api, typedefs: { ...api.typedefs, Foreign: 'enum ForeignEnum' },
                 classes: api.classes.map((c) => (c === well ? { ...well, properties: [...well.properties, foreign] } : c)) };
  const made = generate({ api: api2, domain: 'gen-sample', classes: ['SampleWell'], hand: HAND, deploymentTarget: '26.0',
                          overrides: OVERRIDES });
  const report = made.report.find((r) => r.class === 'SampleWell');
  assert.equal(report.generated.includes('foreign'), false);
  assert.equal(report.skipped.find((x) => x.name === 'foreign').reason, 'unrecognized type');
});

test('generating again gives byte-identical output', () => {
  const again = generate({ api, domain: 'gen-sample', classes: ['SampleWell'], hand: HAND, deploymentTarget: '26.0', overrides: OVERRIDES });
  assert.deepEqual(again.files, out.files);
});

test('a class that cannot be generated throws at once with the reason', () => {
  assert.throws(() => generate({ api, domain: 'gen-sample', classes: ['Nope'], hand: HAND, deploymentTarget: '26.0' }), /Nope: not in the Sample headers/);
  // Superclass not bound: there is no class on the JS side to inherit from
  const orphan = { ...HAND, classes: new Map([['NSObject', {}]]) };
  assert.throws(() => generate({ api, domain: 'gen-sample', classes: ['SampleWell'], hand: orphan, deploymentTarget: '26.0' }), /SampleWell: superclass SampleItem/);
});
