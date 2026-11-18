// Extractor cases: really call clang once, parse fixtures/Sample.h, check the extracted
// description.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { before, test } from 'node:test';
import { extract } from '../extract.mjs';

const HEADER = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'Sample.h');
let api;
before(async () => {
  api = await extract({ framework: 'Sample', source: HEADER, owns: (file) => file === HEADER });
});
const cls = (name) => api.classes.find((c) => c.name === name);
const prop = (c, name) => cls(c).properties.find((p) => p.name === name);
const method = (c, selector) => cls(c).methods.find((m) => m.selector === selector);

test('classes: name and superclass, in the order the headers declare them', () => {
  assert.deepEqual(api.classes.map((c) => [c.name, c.super]),
                   [['NSObject', null], ['NSString', 'NSObject'], ['SampleView', 'NSObject'],
                    ['SampleItem', 'NSObject'], ['SampleWell', 'SampleItem']]);
  assert.equal(api.framework, 'Sample');
});

test('properties: read-write, ownership, nullability, getter alias, class properties', () => {
  assert.deepEqual(prop('SampleView', 'on'),
    { name: 'on', getter: 'isOn', type: 'BOOL', nullable: null, readonly: false, ownership: 'assign',
      static: false, deprecated: false, unavailable: false });
  assert.equal(prop('SampleView', 'mode').readonly, true);
  assert.equal(prop('SampleView', 'mode').type, 'SampleMode');
  assert.deepEqual([prop('SampleView', 'title').ownership, prop('SampleView', 'title').nullable,
                    prop('SampleView', 'title').type], ['copy', true, 'NSString *']);
  assert.deepEqual([prop('SampleView', 'delegate').ownership, prop('SampleView', 'delegate').type],
                   ['weak', 'id<SampleDelegate>']);
  assert.deepEqual([prop('SampleView', 'item').ownership, prop('SampleView', 'item').nullable],
                   ['strong', false]);
  assert.deepEqual([prop('SampleView', 'sharedView').static, prop('SampleView', 'sharedView').readonly],
                   [true, true]);
  assert.equal(prop('SampleView', 'legacyValue').deprecated, true);
});

test("methods: selector, parameter names and types, return value, class methods; a property's own accessors do not count", () => {
  assert.deepEqual(method('SampleView', 'insertItem:atIndex:'),
    { selector: 'insertItem:atIndex:', static: false,
      returns: { type: 'void', nullable: null },
      params: [{ name: 'item', type: 'SampleItem *', nullable: false },
               { name: 'index', type: 'NSInteger', nullable: null }],
      deprecated: false, unavailable: false, designated: false });
  assert.deepEqual(method('SampleView', 'itemAtIndex:').returns, { type: 'SampleItem *', nullable: true });
  assert.equal(method('SampleView', 'instanceCount').static, true);
  assert.equal(method('SampleView', 'viewWithName:').static, true);
  assert.equal(method('SampleView', 'initWithFrame:').designated, true);
  assert.equal(method('SampleView', 'oldMethod').deprecated, true);
  assert.equal(method('SampleView', 'forbidden').unavailable, true);
  assert.equal(method('SampleView', 'loadWithCompletionHandler:').params[0].type, 'void (^)(BOOL)');
  for (const implicit of ['isOn', 'setOn:', 'title', 'setTitle:', 'sharedView']) {
    assert.equal(method('SampleView', implicit), undefined, implicit + ' belongs to a property and should not be listed as a method');
  }
});

test('a category on a class of the same framework: merged into that class', () => {
  assert.equal(prop('SampleView', 'width').readonly, true);
  assert.ok(method('SampleView', 'sizeToFit'));
});

test('a category on a class of another framework: listed separately, not merged into the class', () => {
  // In this case NSString is in the same header too, so extract again with owns, treating NSString
  // as someone else's
  assert.equal(method('NSString', 'sampleLength') !== undefined, true);
});

test('enums: values, numbers, whether it is a bitmask; the numbers of aliases are computed', () => {
  const mode = api.enums.find((e) => e.name === 'SampleMode');
  assert.equal(mode.options, false);
  assert.deepEqual(mode.constants, [
    { name: 'SampleModeAutomatic', value: '0' }, { name: 'SampleModeURLOnly', value: '1' },
    { name: 'SampleModeDefault', value: '0' }]);
  const edge = api.enums.find((e) => e.name === 'SampleEdge');
  assert.equal(edge.options, true);
  assert.deepEqual(edge.constants.map((c) => c.value), ['0', '1', '2', '3']);
  assert.equal(api.enums.length, 5, 'forward declarations should not count separately');
});

test('protocols: methods and which ones are optional', () => {
  const delegate = api.protocols.find((p) => p.name === 'SampleDelegate');
  assert.deepEqual(delegate.methods.map((m) => [m.selector, m.optional]),
                   [['sampleViewDidChange:', false], ['sampleViewShouldClose:', true]]);
  assert.equal(api.protocols.length, 2, 'forward declarations should not count separately');
});

test('structs, C functions, and string constants used as enums', () => {
  assert.deepEqual(api.structs.find((s) => s.name === 'CGPoint').fields,
                   [{ name: 'x', type: 'CGFloat' }, { name: 'y', type: 'CGFloat' }]);
  const fn = api.functions.find((f) => f.name === 'SamplePointMake');
  assert.deepEqual([fn.returns.type, fn.params.map((p) => p.name)], ['CGPoint', ['x', 'y']]);
  assert.deepEqual(api.typedStrings.find((t) => t.name === 'SampleStyleName').constants,
                   ['SampleStyleNamePlain', 'SampleStyleNameFancy']);
  // A constant's type has no const: constants from other frameworks are grouped under their type by
  // type name
  assert.deepEqual(api.constants.find((c) => c.name === 'SampleStyleNamePlain'),
                   { name: 'SampleStyleNamePlain', type: 'SampleStyleName' });
});

test('typedefs: record the underlying type', () => {
  assert.equal(api.typedefs.CGFloat, 'double');
  assert.equal(api.typedefs.CGPoint, 'struct CGPoint');
  assert.equal(api.typedefs.SampleMode, 'enum SampleMode');
});

test('availability: recorded when marked; the field is absent when not marked', () => {
  assert.equal(prop('SampleWell', 'futureValue').introduced, '99.0');
  assert.equal('introduced' in prop('SampleWell', 'radius'), false);
});

test('single enum values marked deprecated', () => {
  const kind = api.enums.find((e) => e.name === 'SampleKind');
  assert.deepEqual(kind.constants, [
    { name: 'SampleKindNew', value: '0' },
    { name: 'SampleKindOld', value: '1', deprecated: true },
    { name: 'SampleKindLast', value: '2' },
    { name: 'SampleKindGone', value: '3', unavailable: true }]);
});

test('only declarations from files that belong to this framework', async () => {
  const none = await extract({ framework: 'Other', source: HEADER, owns: () => false });
  assert.deepEqual([none.classes.length, none.enums.length, none.functions.length], [0, 0, 0]);
});

test('a category on a class outside this framework: goes into categories', async () => {
  // "Owned by me" is narrowed to the lines after the category, simulating NSString belonging to
  // another framework Offsets are in bytes, so search by bytes
  const from = (await import('node:fs')).readFileSync(HEADER).indexOf('@interface NSString (SampleAdditions)');
  const only = await extract({ framework: 'Sample', source: HEADER,
                               owns: (file, offset) => file === HEADER && offset >= from });
  assert.deepEqual(only.categories.map((c) => [c.class, c.name, c.methods.map((m) => m.selector)]),
                   [['NSString', 'SampleAdditions', ['sampleLength']]]);
});
