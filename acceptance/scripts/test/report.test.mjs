// The part of the runner that judges the result: parsing the log, comparing with the baseline,
// deciding the exit code.
// Tested with saved log excerpts, without launching a simulator.
//
//   cd acceptance && npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  compareBaseline, formatBaseline, judge, knownSteps, normalizeName, parseBaseline, parseLog,
  resolveSteps, updateBaseline,
} from '../lib/report.mjs';

const DONE = '[JS][log] [acceptance] done {"asserts":3,"failed":0}';

test('counts passed, failed and unverified lines', () => {
  const r = parseLog([
    '[JS][log]   ✓ alpha 默认 1 = 1',
    '[JS][log]   ✓ 兑现的是 CLLocation = true',
    '[JS][log]   ✗ 垂直精度无效时 altitude 是 null = false（期望 true）',
    '[JS][log]   ! 软键盘没弹出来（guide 高 34），这一条未验证',
    '[JS][log]     位置：37.33490, -122.00900 ±5 m',
    DONE,
  ].join('\n'));
  assert.equal(r.passed, 2);
  assert.equal(r.failed, 1);
  assert.deepEqual(r.failures, ['垂直精度无效时 altitude 是 null = false（期望 true）']);
  assert.deepEqual(r.unverified, ['软键盘没弹出来（guide 高 34），这一条未验证']);
  assert.deepEqual(r.done, { asserts: 3, failed: 0 });
});

test('recognizes lines without the runtime prefix (a ✓ printed directly at the top level)', () => {
  const r = parseLog('✓ 屏幕上：一个纵向滚动的瀑布\n  ✗ 步骤 stepAlerts 中途抛了，它后面的断言没跑: boom');
  assert.equal(r.passed, 1);
  assert.equal(r.failed, 1);
});

test('lines that are not assertions do not count: build output, ordinary logs, a marker in the middle of a line', () => {
  const r = parseLog([
    '** BUILD SUCCEEDED **',
    '[JS][log]   实测：biometryType = none',
    '[JS][log]   → 这一行中间有个 ✓ 但不是断言',
    '[JS][warn] Timer callback blocked the main thread for 108 ms',
  ].join('\n'));
  assert.equal(r.passed + r.failed, 0);
  assert.equal(r.unverified.length, 0);
  assert.equal(r.done, null);
});

test('assertion names: up to the first " = ", digits replaced with #', () => {
  assert.equal(normalizeName('1 MB 的 Blob：长度'), '# MB 的 Blob：长度');
  assert.equal(normalizeName('下载完成 11879 字节，type'), '下载完成 # 字节，type');
  assert.equal(normalizeName('均值在 127.5 ± 2 以内'), '均值在 # ± # 以内');
  const r = parseLog([
    '[JS][log]   ✓ 1 MB 的 Blob：长度 = 1048576',
    '[JS][log]   ✓ 收到 error | message = Uncaught Error: x | lineno = 19592',
    '[JS][log]   ✓ 没有等号的一行',
    '[JS][log]   ✗ 1 MB 的 Blob：长度 = 3（期望 1048576）',
  ].join('\n'));
  assert.deepEqual([...r.names].sort(),
                   ['# MB 的 Blob：长度', '收到 error | message', '没有等号的一行'].sort());
});

test('end marker: null when absent, also null when malformed', () => {
  assert.equal(parseLog('[JS][log]   ✓ a = 1').done, null);
  assert.equal(parseLog('[JS][log] [acceptance] done {oops').done, null);
  assert.deepEqual(parseLog(DONE).done, { asserts: 3, failed: 0 });
});

test('baseline file: required and optional names survive a round trip', () => {
  const text = '# notes\n\n+ alpha 默认 #\n? 对照组被回收了\n+ beta\na line without a marker is ignored\n';
  const b = parseBaseline(text);
  assert.deepEqual([...b.required].sort(), ['alpha 默认 #', 'beta']);
  assert.deepEqual([...b.optional], ['对照组被回收了']);
  const again = parseBaseline(formatBaseline(b));
  assert.deepEqual([...again.required].sort(), [...b.required].sort());
  assert.deepEqual([...again.optional], [...b.optional]);
});

test('baseline file: names that themselves start with # or ? read back correctly', () => {
  const b = { required: new Set(['# MB 的 Blob：长度', '? 开头的名字', '+ 开头的名字']),
              optional: new Set(['# 秒之后被回收']) };
  const again = parseBaseline(formatBaseline(b));
  assert.deepEqual([...again.required].sort(), [...b.required].sort());
  assert.deepEqual([...again.optional], [...b.optional]);
});

test('baseline comparison: reports missing required names and unseen names; missing optional names do not count', () => {
  const baseline = parseBaseline('+ a\n+ b\n? c\n');
  assert.deepEqual(compareBaseline(new Set(['a', 'b', 'c']), baseline), { missing: [], unknown: [] });
  assert.deepEqual(compareBaseline(new Set(['a', 'b']), baseline), { missing: [], unknown: [] });
  assert.deepEqual(compareBaseline(new Set(['a', 'x']), baseline), { missing: ['b'], unknown: ['x'] });
});

test('baseline update: new names become required, removed ones are dropped, optional ones stay', () => {
  const baseline = parseBaseline('+ a\n+ b\n? c\n');
  const next = updateBaseline(new Set(['a', 'x']), baseline, { markMissingOptional: false });
  assert.deepEqual([...next.required].sort(), ['a', 'x']);
  assert.deepEqual([...next.optional], ['c']);
});

test('baseline update: names missing from this run become optional', () => {
  const baseline = parseBaseline('+ a\n+ b\n? c\n');
  const next = updateBaseline(new Set(['a', 'c']), baseline, { markMissingOptional: true });
  assert.deepEqual([...next.required], ['a']);
  // c appeared on this run, but it is already "may be missing", so it is not promoted back
  assert.deepEqual([...next.optional].sort(), ['b', 'c']);
});

const good = () => parseLog('[JS][log]   ✓ a = 1\n[JS][log]   ✓ b = 2\n' + DONE);
const baselineAB = () => parseBaseline('+ a\n+ b\n');

test('verdict: passes only when all assertions passed, the end marker is present and the baseline matches', () => {
  const v = judge({ parsed: good(), baseline: baselineAB(), exit: 'done' });
  assert.equal(v.ok, true);
  assert.deepEqual(v.reasons, []);
});

test('verdict: any failed assertion fails the run and is named in the reasons', () => {
  const parsed = parseLog('[JS][log]   ✓ a = 1\n[JS][log]   ✗ b = 3（期望 2）\n' + DONE);
  const v = judge({ parsed, baseline: baselineAB(), exit: 'done' });
  assert.equal(v.ok, false);
  assert.match(v.reasons.join('\n'), /1 assertion\(s\) failed/);
  assert.match(v.reasons.join('\n'), /b = 3（期望 2）/);
});

test('verdict: build failure, timeout and early app exit each have their own reason', () => {
  const parsed = parseLog('[JS][log]   ✓ a = 1');
  assert.match(judge({ parsed, baseline: baselineAB(), exit: 'build-failed' }).reasons.join('\n'), /build or install failed/);
  assert.match(judge({ parsed, baseline: baselineAB(), exit: 'timeout' }).reasons.join('\n'), /no end marker within the time limit/);
  assert.match(judge({ parsed, baseline: baselineAB(), exit: 'exited' }).reasons.join('\n'), /exited early/);
  for (const exit of ['build-failed', 'timeout', 'exited']) {
    assert.equal(judge({ parsed, baseline: baselineAB(), exit }).ok, false);
  }
});

test('verdict: an unfinished run does not report what is missing from the baseline (that is a consequence of not finishing, not the cause)', () => {
  const parsed = parseLog('[JS][log]   ✓ a = 1');
  const v = judge({ parsed, baseline: baselineAB(), exit: 'exited' });
  assert.doesNotMatch(v.reasons.join('\n'), /baseline/);
});

test('verdict: fails when the baseline does not match', () => {
  const parsed = parseLog('[JS][log]   ✓ a = 1\n[JS][log]   ✓ x = 2\n' + DONE);
  const v = judge({ parsed, baseline: baselineAB(), exit: 'done' });
  assert.equal(v.ok, false);
  assert.match(v.reasons.join('\n'), /in the baseline but missing from this run: 1/);
  assert.match(v.reasons.join('\n'), /in this run but not in the baseline: 1/);
});

test('verdict: without a baseline (real device, first run) nothing is compared, only the assertions count', () => {
  const v = judge({ parsed: good(), baseline: null, exit: 'done' });
  assert.equal(v.ok, true);
});

test('verdict: no assertions at all is not a pass', () => {
  const v = judge({ parsed: parseLog(DONE), baseline: null, exit: 'done' });
  assert.equal(v.ok, false);
  assert.match(v.reasons.join('\n'), /no assertions at all/);
});

// ---- Running only the given steps ----

const MAIN = [
  "  run('stepSubclass', () => stepSubclass());",
  "  run('stepWindow', () => stepWindow(ctx));",
  "  ctx.webViewDone = run('stepWebView', () => stepWebView(ctx));",
  "    ['stepCoreLocation', () => stepCoreLocation(ctx)],",
  "    ['stepLifetime', () => { ctx.quiet = stepLifetime(ctx); }],",
  "  // 'stepNotReal' mentioned in a comment does not count",
].join('\n');

test('recognizes the steps registered in the entry file', () => {
  assert.deepEqual(knownSteps(MAIN),
                   ['stepSubclass', 'stepWindow', 'stepWebView', 'stepCoreLocation', 'stepLifetime']);
});

test('no step recognized in the entry file: the recognition is out of date and must be reported', () => {
  assert.throws(() => knownSteps('const nothing = 1;'), /verify\.mjs/);
});

test('step names: accepted with or without the step prefix and in either initial case', () => {
  const known = ['stepWindow', 'stepCoreLocation', 'stepWebView'];
  assert.deepEqual(resolveSteps('coreLocation', known), { steps: ['stepCoreLocation'], unknown: [] });
  assert.deepEqual(resolveSteps('CoreLocation,stepWebView', known),
                   { steps: ['stepCoreLocation', 'stepWebView'], unknown: [] });
  assert.deepEqual(resolveSteps(' webView , coreLocation ', known),
                   { steps: ['stepWebView', 'stepCoreLocation'], unknown: [] });
});

test('step names: unknown ones are listed, duplicates count once, empty ones are ignored', () => {
  const known = ['stepWindow', 'stepCoreLocation'];
  assert.deepEqual(resolveSteps('coreLocation,nope,coreLocation,,Nope2', known),
                   { steps: ['stepCoreLocation'], unknown: ['nope', 'Nope2'] });
  assert.deepEqual(resolveSteps('', known), { steps: [], unknown: [] });
});

test('verdict: a run of selected steps counts only when the app reports the same steps', () => {
  const log = '[JS][log]   ✓ a = 1\n[JS][log] [acceptance] done ' +
              '{"asserts":1,"failed":0,"steps":["stepCoreLocation"]}';
  const v = judge({ parsed: parseLog(log), baseline: null, exit: 'done', steps: ['stepCoreLocation'] });
  assert.equal(v.ok, true);
});

test('verdict: fails when selected steps were requested but the app ran all of them (the filter did not take effect)', () => {
  const v = judge({ parsed: good(), baseline: null, exit: 'done', steps: ['stepCoreLocation'] });
  assert.equal(v.ok, false);
  assert.match(v.reasons.join('\n'), /step filter did not take effect/);
});

test('verdict: fails when all steps were requested but the app ran only some', () => {
  const log = '[JS][log]   ✓ a = 1\n[JS][log] [acceptance] done ' +
              '{"asserts":1,"failed":0,"steps":["stepCoreLocation"]}';
  const v = judge({ parsed: parseLog(log), baseline: null, exit: 'done', steps: null });
  assert.equal(v.ok, false);
  assert.match(v.reasons.join('\n'), /ran only some/);
});

test('verdict: fails when the app reports different steps than requested', () => {
  const log = '[JS][log]   ✓ a = 1\n[JS][log] [acceptance] done ' +
              '{"asserts":1,"failed":0,"steps":["stepWebView"]}';
  const v = judge({ parsed: parseLog(log), baseline: null, exit: 'done', steps: ['stepCoreLocation'] });
  assert.equal(v.ok, false);
  assert.match(v.reasons.join('\n'), /stepWebView/);
});

test('verdict: an unfinished run does not report a step mismatch (there is no end marker yet)', () => {
  const parsed = parseLog('[JS][log]   ✓ a = 1');
  const v = judge({ parsed, baseline: null, exit: 'exited', steps: ['stepCoreLocation'] });
  assert.doesNotMatch(v.reasons.join('\n'), /filter/);
});

test('parseLog: lines ending in two carriage returns are still recognized (the terminal sometimes adds one)', () => {
  const parsed = parseLog('[JS][log]   ✓ 甲 = 1\r\n[JS][log]   ✓ 乙 = 2\r\r\n[JS][log]   ✗ 丙 = 3（期望 4）\r\r\n' +
                          '[JS][log] [acceptance] done {"asserts":3,"failed":1}\r\r\n');
  assert.equal(parsed.passed, 2);
  assert.equal(parsed.failed, 1);
  assert.deepEqual([...parsed.names].sort(), ['丙', '乙', '甲']);
  assert.deepEqual(parsed.done, { asserts: 3, failed: 1 });
});
