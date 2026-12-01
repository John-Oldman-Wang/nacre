// Comparison: which members bound classes still lack, and how much the mechanical rules get right
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractAndroid } from '../extract.mjs';
import { report, reportMarkdown } from '../report.mjs';
import { fixture } from './fixture.mjs';

const api = extractAndroid({
  jar: fixture().jar,
  annotations: fixture().annotations,
  apiVersions: fixture().apiVersions,
  packages: ['android.fixture.', 'android.view.'],
});

const surface = {
  classes: new Map([
    ['Gadget', { native: true, parent: null, members: new Set(['orientation', 'isEnabled', 'label', 'reset', 'tapCount', 'isVisible']),
                 statics: new Set(['create']) }],
  ]),
  java: new Map([['Gadget', 'android.fixture.Gadget']]),
};

const r = report(api, surface, { exclude: { 'android.fixture.Gadget': ['getProgress'] } }, { minSdk: 30 });
const gadget = r.classes.find((c) => c.js === 'Gadget');

test('compare: a name the mechanical rules produce that is also handwritten counts as matched', () => {
  assert.deepEqual(gadget.matched.sort(), ['create', 'isEnabled', 'isVisible', 'label', 'orientation', 'reset']);
});

test('compare: handwritten names the rules cannot produce are listed separately', () => {
  assert.deepEqual(gadget.onlyHandwritten, ['tapCount']);
});

test('compare: missing members, without the ones decided not to bind', () => {
  const missing = gadget.missing.map((m) => m.js);
  assert.ok(missing.includes('tint'));
  assert.ok(missing.includes('canScroll'));
  assert.ok(!missing.includes('progress'), 'getProgress is in exclude');
  assert.ok(!missing.includes('isEnabled'));
});

test('compare: members that need review (overloads, listeners) are listed too, with Java signatures', () => {
  const todo = gadget.todo.map((t) => t.member);
  assert.ok(todo.includes('scrollTo'));
  assert.ok(todo.includes('setOnTapListener'));
  assert.ok(gadget.missing.find((m) => m.js === 'tint').java.includes('setTint(int)'));
});

test('compare: JS classes not found in Java are listed separately', () => {
  const r2 = report(api, { classes: new Map([['Nope', { native: true, parent: null, members: new Set(), statics: new Set() }]]),
                           java: new Map() }, {}, { minSdk: 30 });
  assert.deepEqual(r2.unresolved, ['Nope']);
});

test('the report is Markdown: one section per class, totals at the top', () => {
  const md = reportMarkdown(r);
  assert.match(md, /## Gadget \(android\.fixture\.Gadget\)/);
  assert.match(md, /Matched 6/);
  assert.match(md, /`tint`/);
});
