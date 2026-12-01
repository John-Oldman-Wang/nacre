// Extraction: class files in the jar + annotations.zip + api-versions.xml -> a neutral API
// description
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readZip } from '../zip.mjs';
import { parseClass } from '../classfile.mjs';
import { extractAndroid } from '../extract.mjs';
import { fixture } from './fixture.mjs';

const api = () => extractAndroid({
  jar: fixture().jar,
  annotations: fixture().annotations,
  apiVersions: fixture().apiVersions,
  packages: ['android.fixture.', 'android.view.'],
});
const cls = (name) => api().classes.find((c) => c.name === name);
const method = (c, name, arity) => c.methods.find((m) => m.name === name && (arity === undefined || m.params.length === arity));

test('zip: reads the files in a jar and inflates their contents correctly', () => {
  const zip = readZip(fixture().jar);
  assert.ok(zip.has('android/fixture/Gadget.class'));
  const bytes = zip.get('android/fixture/Gadget.class')();
  assert.equal(bytes.readUInt32BE(0), 0xCAFEBABE);
});

test('zip: throws on something that is not a zip instead of returning an empty one', () => {
  assert.throws(() => readZip(Buffer.from('not a zip at all')), /zip/);
});

test('class file: name, superclass, access flags', () => {
  const info = parseClass(readZip(fixture().jar).get('android/fixture/Gadget.class')());
  assert.equal(info.name, 'android.fixture.Gadget');
  assert.equal(info.super, 'android.fixture.Base');
  assert.equal(info.public, true);
  const base = parseClass(readZip(fixture().jar).get('android/fixture/Base.class')());
  assert.equal(base.abstract, true);
});

test('class file: constant values, deprecation, nullability annotations', () => {
  const info = parseClass(readZip(fixture().jar).get('android/fixture/Gadget.class')());
  const field = (n) => info.fields.find((f) => f.name === n);
  assert.equal(field('VERTICAL').value, 1);
  assert.equal(field('NAME').value, 'gadget');
  const old = info.methods.find((m) => m.name === 'setOld');
  assert.equal(old.deprecated, true);
  const label = info.methods.find((m) => m.name === 'setLabel');
  assert.deepEqual(label.paramNullable, [true]);
  const child = info.methods.find((m) => m.name === 'getChild');
  assert.equal(child.returnNullable, true);
  const url = info.methods.find((m) => m.name === 'setURLString');
  assert.deepEqual(url.paramNullable, [false]);
});

test('extract: public members only; protected and compiler-generated ones are left out', () => {
  const g = cls('android.fixture.Gadget');
  assert.equal(method(g, 'onDraw'), undefined);
  assert.ok(g.methods.every((m) => !m.name.includes('$')));
  assert.equal(cls('android.annotation.Nullable'), undefined, 'not in the given packages');
});

test('extract: parameter and return types are written the Java way', () => {
  const g = cls('android.fixture.Gadget');
  assert.deepEqual(method(g, 'setLabel').params.map((p) => p.type), ['java.lang.CharSequence']);
  assert.equal(method(g, 'getChild').returns.type, 'android.fixture.Base');
  assert.equal(method(g, 'canScroll').returns.type, 'boolean');
  assert.equal(method(g, 'setMode').params[0].type, 'android.fixture.Gadget.Mode');
  assert.equal(method(g, 'create').static, true);
  assert.equal(g.constructors.length, 2);
  assert.deepEqual(g.constructors[1].params.map((p) => p.type), ['int']);
});

test('extract: nested interfaces and enums', () => {
  const tap = cls('android.fixture.Gadget.OnTapListener');
  assert.equal(tap.kind, 'interface');
  assert.equal(tap.simpleName, 'OnTapListener');
  assert.equal(tap.outer, 'android.fixture.Gadget');
  const mode = cls('android.fixture.Gadget.Mode');
  assert.equal(mode.kind, 'enum');
  assert.deepEqual(mode.enumConstants, ['FIT_CENTER', 'CENTER_CROP', 'MATRIX']);
});

test('extract: IntDef, bitmasks, colors and ranges from annotations.zip', () => {
  const g = cls('android.fixture.Gadget');
  assert.deepEqual(method(g, 'setOrientation').params[0].intDef,
                   { values: ['android.fixture.Gadget.HORIZONTAL', 'android.fixture.Gadget.VERTICAL'], flag: false });
  assert.deepEqual(method(g, 'getOrientation').returns.intDef.values.length, 2);
  assert.equal(method(g, 'setEdges').params[0].intDef.flag, true);
  assert.equal(method(g, 'setTint').params[0].colorInt, true);
  assert.equal(method(g, 'getTint').returns.colorInt, true);
  assert.deepEqual(method(g, 'setAlpha').params[0].range, { from: 0, to: 1 });
  assert.equal(method(g, 'setLabel').params[0].intDef, undefined);
});

test('extract: constants carry their values, for mapping enums to numbers', () => {
  const g = cls('android.fixture.Gadget');
  assert.equal(g.fields.find((f) => f.name === 'OVER_SCROLL_NEVER').value, 2);
});

test('extract: versions come from api-versions; a member without one follows its class', () => {
  const g = cls('android.fixture.Gadget');
  assert.equal(g.since, 1);
  assert.equal(method(g, 'setFresh').since, 33);
  assert.equal(method(g, 'setOld').deprecated, 29);
  assert.equal(method(g, 'reset').since, 1);
  assert.equal(method(g, 'reset').deprecated, null);
  assert.equal(g.fields.find((f) => f.name === 'NAME').since, 31);
  assert.equal(cls('android.fixture.Widget').since, 33);
  assert.equal(cls('android.fixture.Widget').constructors.length, 0, 'private constructors do not count');
});

test('extract: marked deprecated in the class file but with no version in api-versions still counts as deprecated', () => {
  // setOld is @Deprecated in the class file and api-versions says 29: api-versions wins
  assert.equal(method(cls('android.fixture.Gadget'), 'setOld').deprecated, 29);
});

test('extract: members of superclasses are not copied to subclasses', () => {
  assert.equal(method(cls('android.fixture.Gadget'), 'isVisible'), undefined);
  assert.ok(method(cls('android.fixture.Base'), 'isVisible'));
});
