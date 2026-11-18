// Mechanical rule cases: what the established conventions produce when applied.
//
//   node --test ios/scripts/bindgen/test/
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lowerFirst, enumValues, methodShape, propertyName, typeKind } from '../rules.mjs';

test('lowercasing the first letter: a leading acronym is lowercased as a whole', () => {
  assert.equal(lowerFirst('Automatic'), 'automatic');
  assert.equal(lowerFirst('URL'), 'url');
  assert.equal(lowerFirst('URLOnly'), 'urlOnly');
  assert.equal(lowerFirst('ASCIICapable'), 'asciiCapable');
  assert.equal(lowerFirst('EmailAddress'), 'emailAddress');
  assert.equal(lowerFirst('X'), 'x');
  assert.equal(lowerFirst('3D'), '3D');
});

test('enums: drop the type prefix and lowercase the first letter', () => {
  const out = enumValues({ name: 'SampleMode', constants: [
    { name: 'SampleModeAutomatic', value: '0' }, { name: 'SampleModeURLOnly', value: '1' }] });
  assert.deepEqual(out.values.map((v) => v.js), ['automatic', 'urlOnly']);
  assert.equal(out.prefixIsTypeName, true);
});

test('enums: two names for one number; the one declared first is the main name, the later one an alias', () => {
  const out = enumValues({ name: 'SampleMode', constants: [
    { name: 'SampleModeAutomatic', value: '0' }, { name: 'SampleModeURLOnly', value: '1' },
    { name: 'SampleModeDefault', value: '0' }] });
  assert.deepEqual(out.values.map((v) => [v.js, v.aliasOf]),
                   [['automatic', null], ['urlOnly', null], ['default', 'automatic']]);
});

// The hand-written convention was set by NSLineBreakMode: the value is NSLineBreakByWordWrapping,
// and what is removed is the stretch it shares with the type name (NSLineBreak), giving
// byWordWrapping, not wordWrapping
test('enums: when a value does not start with the type name, drop the part it shares with the type name (split by words)', () => {
  const out = enumValues({ name: 'SampleBreakMode', constants: [
    { name: 'SampleBreakByWord', value: '0' }, { name: 'SampleBreakByChar', value: '1' }] });
  assert.equal(out.prefixIsTypeName, false);
  assert.deepEqual(out.values.map((v) => v.js), ['byWord', 'byChar']);
});

test('enums: when the type name is plural, the values use the singular (UNAuthorizationOptionBadge of UNAuthorizationOptions)', () => {
  const out = enumValues({ name: 'SampleOptions', options: true, constants: [
    { name: 'SampleOptionBadge', value: '1' }, { name: 'SampleOptionSound', value: '2' }] });
  assert.deepEqual(out.values.map((v) => v.js), ['badge', 'sound']);
});

test('enums: each value gets its own prefix (LABiometryType mixes in old names such as LABiometryNone)', () => {
  const out = enumValues({ name: 'SampleKindType', constants: [
    { name: 'SampleKindTypeNone', value: '0' }, { name: 'SampleKindTypeFace', value: '1' },
    { name: 'SampleKindNone', value: '0' }] });
  assert.deepEqual(out.values.map((v) => [v.js, v.aliasOf]), [['none', null], ['face', null], ['none', 'none']]);
});

test('enums: the shared part never splits a word', () => {
  // Top and Type both start with T; the shared part only goes up to SampleEdge
  const out = enumValues({ name: 'SampleEdgeType', constants: [
    { name: 'SampleEdgeTop', value: '0' }, { name: 'SampleEdgeTrailing', value: '1' }] });
  assert.deepEqual(out.values.map((v) => v.js), ['top', 'trailing']);
});

test('enums: when the values share only the framework prefix with the type name, fall back to the prefix and suffix the values share', () => {
  // The values of NSAttributedStringKey look like NSFontAttributeName
  const keys = enumValues({ name: 'NSSampleStringKey', constants: [
    { name: 'NSFontAttributeName', value: null }, { name: 'NSParagraphStyleAttributeName', value: null }] });
  assert.deepEqual(keys.values.map((v) => v.js), ['font', 'paragraphStyle']);
  // The values of CACornerMask look like kCALayerMinXMinYCorner: nothing in common with the type
  // name
  const corners = enumValues({ name: 'CASampleMask', constants: [
    { name: 'kCALayerMinXMinYCorner', value: '1' }, { name: 'kCALayerMaxXMinYCorner', value: '2' },
    { name: 'kCALayerMinXMaxYCorner', value: '4' }, { name: 'kCALayerMaxXMaxYCorner', value: '8' }] });
  assert.deepEqual(corners.values.map((v) => v.js), ['minXMinY', 'maxXMinY', 'minXMaxY', 'maxXMaxY']);
  // A suffix must not split a word either: Linear and Cubic have no common suffix
  const modes = enumValues({ name: 'CASampleMode', constants: [
    { name: 'kCAAnimationLinear', value: null }, { name: 'kCAAnimationCubic', value: null }] });
  assert.deepEqual(modes.values.map((v) => v.js), ['linear', 'cubic']);
});

test('enums: the zero value of a bitmask is marked (in JS it is an empty array, not a name)', () => {
  const out = enumValues({ name: 'SampleEdge', options: true, constants: [
    { name: 'SampleEdgeNone', value: '0' }, { name: 'SampleEdgeTop', value: '1' }] });
  assert.deepEqual(out.values.map((v) => [v.js, v.zero]), [['none', true], ['top', false]]);
});

test('method names: the first part of the selector is the method name, the other parts are options keys', () => {
  assert.deepEqual(methodShape('sizeToFit'), { name: 'sizeToFit', options: [], positional: 0 });
  assert.deepEqual(methodShape('addSubview:'), { name: 'addSubview', options: [], positional: 1 });
  assert.deepEqual(methodShape('insertSubview:atIndex:'),
                   { name: 'insertSubview', options: ['atIndex'], positional: 1 });
  assert.deepEqual(methodShape('setOn:animated:'),
                   { name: 'setOn', options: ['animated'], positional: 1 });
});

test('property names: use the getter when it is an alias that starts with is', () => {
  assert.equal(propertyName({ name: 'on', getter: 'isOn' }), 'isOn');
  assert.equal(propertyName({ name: 'title', getter: null }), 'title');
  // Other aliases are not used (rare in headers, and using them would not match the property names)
  assert.equal(propertyName({ name: 'count', getter: 'getCount' }), 'count');
});

test('type kinds: which kind the mechanical rules recognize', () => {
  const ctx = { enums: new Map([['SampleMode', { options: false }], ['SampleEdge', { options: true }]]),
                structs: new Set(['CGPoint']), classes: new Set(['SampleItem', 'NSString']),
                typedefs: new Map([['SampleDistance', 'double'], ['CGRect', 'struct CGRect'],
                                   ['SampleRef', 'struct Sample *'], ['SampleAlias', 'enum SampleMode']]) };
  const kind = (type) => typeKind(type, ctx);
  assert.equal(kind('BOOL'), 'boolean');
  assert.equal(kind('CGFloat'), 'number');
  assert.equal(kind('NSInteger'), 'number');
  assert.equal(kind('NSString *'), 'string');
  assert.equal(kind('UIColor *'), 'color');
  assert.equal(kind('CGColorRef'), 'color');
  assert.equal(kind('SampleMode'), 'enum');
  assert.equal(kind('SampleEdge'), 'options');
  assert.equal(kind('CGPoint'), 'struct');
  assert.equal(kind('SampleItem *'), 'object');
  assert.equal(kind('NSArray<SampleItem *> *'), 'array');
  assert.equal(kind('void (^)(BOOL)'), 'block');
  assert.equal(kind('void'), 'void');
  assert.equal(kind('id<SampleDelegate>'), 'delegate');
  assert.equal(kind('id'), 'unmapped');
  assert.equal(kind('CGPoint *'), 'unmapped');
  assert.equal(kind('SomethingElse *'), 'unmapped');
  // Aliased types are treated as their underlying type
  assert.equal(kind('SampleDistance'), 'number');
  assert.equal(kind('CGRect'), 'struct');
  assert.equal(kind('SampleAlias'), 'enum');
  assert.equal(kind('SampleRef'), 'unmapped');
  // For a method whose last parameter is NSError **, an error becomes a thrown exception in JS
  assert.equal(kind('NSError **'), 'errorOut');
});
