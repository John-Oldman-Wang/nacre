// Mechanical rules: what a Java declaration becomes in JS under the general rules for binding
// classes
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractAndroid } from '../extract.mjs';
import { lowerFirst, enumValueNames, membersOf, globalName, isViewClass } from '../rules.mjs';
import { fixture } from './fixture.mjs';

const api = extractAndroid({
  jar: fixture().jar,
  annotations: fixture().annotations,
  apiVersions: fixture().apiVersions,
  packages: ['android.fixture.', 'android.view.'],
});
const gadget = membersOf(api, 'android.fixture.Gadget', { minSdk: 30 });
const prop = (name) => gadget.properties.find((p) => p.name === name);

test('lowercasing the first letter: a leading acronym is lowercased as a whole', () => {
  assert.equal(lowerFirst('Orientation'), 'orientation');
  assert.equal(lowerFirst('URLString'), 'urlString');
  assert.equal(lowerFirst('URL'), 'url');
  assert.equal(lowerFirst('X'), 'x');
});

test('enum names: drop the prefix the group shares, then write in lower camel case', () => {
  assert.deepEqual(enumValueNames(['a.B.OVER_SCROLL_ALWAYS', 'a.B.OVER_SCROLL_IF_CONTENT_SCROLLS', 'a.B.OVER_SCROLL_NEVER']),
                   ['always', 'ifContentScrolls', 'never']);
  assert.deepEqual(enumValueNames(['a.B.HORIZONTAL', 'a.B.VERTICAL']), ['horizontal', 'vertical']);
  assert.deepEqual(enumValueNames(['a.B.EDGE_TOP']), ['edgeTop'], 'a single value keeps its prefix');
  assert.deepEqual(enumValueNames(['FIT_CENTER', 'CENTER_CROP', 'MATRIX']), ['fitCenter', 'centerCrop', 'matrix']);
  // If what remains after removing the prefix starts with a digit, one segment of the prefix is
  // kept
  assert.deepEqual(enumValueNames(['a.B.SIZE_1X', 'a.B.SIZE_2X']), ['size1x', 'size2x']);
});

test('properties: a getter and a setter merge into one', () => {
  assert.deepEqual(prop('orientation').type, { kind: 'enum', values: ['horizontal', 'vertical'],
    constants: ['android.fixture.Gadget.HORIZONTAL', 'android.fixture.Gadget.VERTICAL'] });
  assert.equal(prop('orientation').readonly, false);
  assert.equal(prop('orientation').getter, 'getOrientation');
  assert.equal(prop('orientation').setter, 'setOrientation');
});

test('properties: a getter starting with is keeps is in the name, as Kotlin does', () => {
  assert.equal(prop('isEnabled').type.kind, 'boolean');
  assert.equal(prop('isEnabled').setter, 'setEnabled');
});

test('properties: a setter alone is a property too (one thing is said once)', () => {
  const label = prop('label');
  assert.equal(label.getter, null);
  assert.equal(label.readonly, false);
  assert.deepEqual(label.type, { kind: 'string', nullable: true });
});

test('properties: a getter alone is read-only', () => {
  assert.equal(prop('progress').readonly, true);
  assert.equal(prop('progress').type.kind, 'number');
});

test('properties: colors, ranges, bitmasks, Java enums, objects, names starting with an acronym', () => {
  assert.equal(prop('tint').type.kind, 'color');
  assert.deepEqual(prop('alpha').type, { kind: 'number', range: { from: 0, to: 1 } });
  assert.equal(prop('edges').type.kind, 'flags');
  assert.deepEqual(prop('edges').type.values, ['top', 'bottom']);
  assert.deepEqual(prop('overScrollMode').type.values, ['always', 'ifContentScrolls', 'never']);
  assert.deepEqual(prop('mode').type, { kind: 'javaEnum', values: ['fitCenter', 'centerCrop', 'matrix'],
    constants: ['FIT_CENTER', 'CENTER_CROP', 'MATRIX'], javaType: 'android.fixture.Gadget.Mode' });
  assert.deepEqual(prop('child').type, { kind: 'object', javaType: 'android.fixture.Base', nullable: true });
  assert.ok(prop('urlString'));
});

test('properties: superclass members do not count on the subclass, nor do the subclass overrides', () => {
  assert.equal(prop('isVisible'), undefined);
  assert.equal(prop('visible'), undefined);
  assert.ok(gadget.skipped.some((t) => t.member === 'setVisible' && t.reason === 'inherited'));
});

test('callbacks the system calls (on..., dispatch...) are not methods for JS to call', () => {
  assert.equal(gadget.methods.find((x) => x.name === 'onAttached'), undefined);
  assert.equal(gadget.methods.find((x) => x.name === 'dispatchPoke'), undefined);
  assert.ok(gadget.skipped.some((t) => t.member === 'onAttached' && t.reason === 'callback'));
  assert.ok(gadget.skipped.some((t) => t.member === 'dispatchPoke' && t.reason === 'callback'));
});

test('methods: ordinary methods, enum parameters, static methods', () => {
  const m = (n) => gadget.methods.find((x) => x.name === n);
  assert.deepEqual(m('canScroll').params.map((p) => p.type.kind), ['enum']);
  assert.equal(m('canScroll').returns.kind, 'boolean');
  assert.equal(m('reset').params.length, 0);
  assert.equal(m('create').static, true);
});

test('methods: overloads are left to the developer', () => {
  assert.equal(gadget.methods.find((x) => x.name === 'scrollTo'), undefined);
  assert.ok(gadget.todo.some((t) => t.member === 'scrollTo' && t.reason === 'overloaded'));
});

test('events: listeners are left to the developer to name, not treated as properties or methods', () => {
  assert.equal(prop('onTapListener'), undefined);
  assert.equal(gadget.methods.find((x) => x.name === 'addChangeListener'), undefined);
  assert.ok(gadget.todo.some((t) => t.member === 'setOnTapListener' && t.reason === 'listener'));
  assert.ok(gadget.todo.some((t) => t.member === 'addChangeListener' && t.reason === 'listener'));
});

test('deprecated members are dropped; members only in newer versions are marked', () => {
  assert.equal(prop('old'), undefined);
  assert.ok(gadget.skipped.some((t) => t.member === 'setOld' && t.reason === 'deprecated'));
  assert.equal(prop('fresh').since, 33);
  assert.equal(prop('orientation').since, null, 'members present in the minimum version are not marked');
});

test('constructors: parameters are left to the developer (views take no arguments to new; others use options)', () => {
  assert.equal(gadget.constructors.length, 2);
  assert.equal(membersOf(api, 'android.fixture.Widget', { minSdk: 30 }).constructors.length, 0);
});

test('is it a view: android.view.View is in the superclass chain', () => {
  assert.equal(isViewClass(api, 'android.fixture.Knob'), true);
  assert.equal(isViewClass(api, 'android.view.View'), true);
  assert.equal(isViewClass(api, 'android.fixture.Gadget'), false);
});

test('global names: a name that clashes with a reserved name gets an A prefix', () => {
  const reserved = new Set(['Image', 'Event']);
  assert.equal(globalName('android.media.Image', { reserved }), 'AImage');
  assert.equal(globalName('android.widget.TextView', { reserved }), 'TextView');
});

test('global names: same name in different packages; the deprecated one yields, the one bound later gets the last package segment as a prefix', () => {
  const reserved = new Set();
  const owners = { Matrix: 'android.graphics', Camera: 'android.graphics' };
  assert.equal(globalName('android.graphics.Matrix', { reserved, owners }), 'Matrix');
  assert.equal(globalName('android.opengl.Matrix', { reserved, owners }), 'OpenglMatrix');
  assert.equal(globalName('android.hardware.Camera', { reserved, owners }), 'HardwareCamera');
  // Names the table does not yet assign an owner for: left to a person to decide, not guessed
  assert.throws(() => globalName('android.os.Message', { reserved, owners, duplicates: new Set(['Message']) }),
                /Message/);
});
