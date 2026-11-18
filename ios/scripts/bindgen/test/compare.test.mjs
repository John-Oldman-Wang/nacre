// Comparison cases: where what the mechanical rules compute differs from the hand-written type
// definitions.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { before, test } from 'node:test';
import { extract } from '../extract.mjs';
import { readHandwritten } from '../handwritten.mjs';
import { compare } from '../compare.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const HEADER = path.join(DIR, 'Sample.h');
let hand;
let result;
before(async () => {
  const api = await extract({ framework: 'Sample', source: HEADER, owns: (file) => file === HEADER });
  hand = readHandwritten([path.join(DIR, 'sample.d.ts')]);
  result = compare([api], hand);
});
const view = () => result.classes.find((c) => c.name === 'SampleView');
const names = (list) => list.map((m) => m.name).sort();

test('reading type definitions: classes, members, read-only, enum values', () => {
  const c = hand.classes.get('SampleView');
  assert.equal(c.super, 'NSObject');
  assert.deepEqual([c.properties.get('isOn').readonly, c.properties.get('mode').readonly,
                    c.properties.get('title').readonly, c.properties.get('sharedView').static],
                   [false, true, false, true]);
  assert.deepEqual(c.methods.get('insertItem').options, ['atIndex', 'aboveItem']);
  assert.deepEqual(c.methods.get('setOn').options, ['animated']);
  assert.deepEqual(hand.enums.get('SampleMode'), ['automatic', 'urlOnly']);
});

test('reading type definitions: members added to a class by declaration merging belong to that class', () => {
  const merged = readHandwritten([path.join(DIR, 'merge.d.ts')]).classes.get('MergedView');
  assert.deepEqual([...merged.properties.keys()].sort(), ['attributedTitle', 'isMerged', 'tint', 'title']);
  assert.deepEqual([merged.properties.get('isMerged').readonly, merged.properties.get('tint').readonly], [true, false]);
  assert.deepEqual([...merged.methods.keys()].sort(), ['reset', 'setAttributedTitle']);
  assert.deepEqual(merged.methods.get('setAttributedTitle').options, ['forState']);
  assert.equal(readHandwritten([path.join(DIR, 'merge.d.ts')]).classes.has('MergedOptions'), false);
});

test('members on both sides with the same name', () => {
  assert.deepEqual(names(view().same.filter((m) => m.kind === 'property')),
                   ['edges', 'isOn', 'mode', 'sharedView', 'title', 'width']);
  assert.deepEqual(names(view().same.filter((m) => m.kind === 'method')),
                   ['insertItem', 'setOn', 'sizeToFit']);
});

test('overloads with the same name merge into one method: the options keys are the union of the selectors', () => {
  const m = view().same.find((x) => x.name === 'insertItem');
  assert.deepEqual(m.selectors.sort(), ['insertItem:aboveItem:', 'insertItem:atIndex:']);
});

test('same name but mismatched: read-only differs', () => {
  assert.deepEqual(view().different.map((d) => [d.name, d.what]),
                   [['origin', 'readonly']]);
});

test('only handwritten: tell a renamed member from one the headers do not have at all', () => {
  const only = new Map(view().handOnly.map((m) => [m.name, m]));
  assert.deepEqual([...only.keys()].sort(), ['addEventListener', 'item', 'load']);
  assert.equal(only.get('item').guess, 'itemAtIndex:');
  assert.equal(only.get('load').guess, 'loadWithCompletionHandler:');
  assert.equal(only.get('addEventListener').guess, null);
});

test('only in the headers: not bound yet; deprecated and unavailable ones are not gaps', () => {
  assert.deepEqual(names(view().generatedOnly),
                   ['addMarker', 'delegate', 'instanceCount', 'item', 'markerCountWithScale', 'removeMarker', 'viewWithName']);
  assert.deepEqual(names(view().skipped), ['forbidden', 'legacyValue', 'oldMethod']);
});

// Only init… counts as a constructor. Factory class methods such as +viewWithName: are a static
// method on the hand-written side (UIButton.buttonWithType, UIBezierPath.bezierPathWithRect) and
// are compared as ordinary methods
test('constructors are listed apart from ordinary methods; class methods that create objects are ordinary static methods', () => {
  assert.deepEqual(view().constructors, ['initWithFrame:']);
});

test('enums: matching values, extra handwritten values, values in the headers but not handwritten', () => {
  const mode = result.enums.find((e) => e.name === 'SampleMode');
  assert.deepEqual([mode.same.sort(), mode.handOnly, mode.generatedOnly],
                   [['automatic', 'urlOnly'], [], ['default']]);
  const edge = result.enums.find((e) => e.name === 'SampleEdge');
  // none has the value 0, which is an empty array in JS, so it doesn't count as an extra name in
  // the header
  assert.deepEqual([edge.same.sort(), edge.handOnly, edge.generatedOnly.sort()],
                   [['left', 'top'], ['bottom'], ['all']]);
});

test('the totals equal the sums over the classes', () => {
  const t = result.totals;
  assert.equal(t.classes, 1);
  assert.equal(t.same, 9);
  assert.equal(t.different, 1);
  assert.equal(t.handOnly, 3);
  assert.equal(t.generatedOnly, 7);
});
