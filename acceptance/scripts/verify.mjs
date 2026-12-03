#!/usr/bin/env node
// Runs the acceptance tests once and reports pass or fail with the exit code.
//
//   cd acceptance && npm run verify                    Debug
//   cd acceptance && npm run verify -- --release       Release (the configuration that ships)
//   node acceptance/scripts/verify.mjs --runtime=framework --release   uses the prebuilt xcframework
//
//   --steps=a,b                Runs only these steps (plus the step that creates the window). Names
//                              are the step names in src/main.js, with or without the step prefix:
//                              coreLocation, stepCoreLocation. Does not compare with the baseline
//   --update-baseline          Records the list of assertions seen on this run as the baseline (all
//                              must pass first)
//   --mark-missing-optional    With the previous one: ones in the baseline that did not appear on
//                              this run are marked "may be missing" instead of removed
//   --device                   Runs on the connected real device (ios/scripts/run-device.sh). Does
//                              not compare with the baseline: the baseline was recorded on the
//                              simulator, and some checks take different branches on a device
//   --no-baseline              Does not compare with the baseline (other simulators)
//   --timeout=<minutes>        How long to wait for the done marker, 25 by default
//   --from-log=<file>          Does not launch the simulator, only judges an existing log
//
// Exit codes: 0 passed; 1 failed (the reasons are printed at the end); 2 bad command line.
//
// It fails when: building or installing fails; an assertion fails (a step throwing halfway counts
// as a failure too); the done marker does not arrive in time; the App exits early; the list of
// assertions does not match the baseline.
//
// It does only three things: call ios/scripts/run-sim.sh (run-device.sh on a device), save the
// output, wait for the done marker. How it is judged is in lib/report.mjs, which is pure functions
// with tests.
//
// run-sim.sh picks the simulator; set NACRE_SIM=<UDID> to choose one. The baseline was recorded on
// an iPhone Air; on another device the list differs, so use --no-baseline.
import { spawn, spawnSync } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { StringDecoder } from 'node:string_decoder';
import { fileURLToPath } from 'node:url';
import {
  formatBaseline, judge, knownSteps, parseBaseline, parseLog, resolveSteps, updateBaseline,
} from './lib/report.mjs';
import { startTestServer } from './test-server.mjs';
import { TEST_SERVER_PORT } from '../src/test-server-config.js';

// An iPhone reaches the test server on the Mac over the LAN, using the Mac's IPv4 address on the
// LAN (en0, which is Wi-Fi, is tried first).
// null if there is none; then that step is skipped as "server not running", as before
function lanAddress() {
  const all = networkInterfaces();
  const names = ['en0', ...Object.keys(all).filter((name) => name !== 'en0')];
  for (const name of names) {
    for (const item of all[name] || []) {
      if (item.family === 'IPv4' && !item.internal && !item.address.startsWith('169.254.')) return item.address;
    }
  }
  return null;
}
const deviceLan = options => (options.device ? lanAddress() : null);

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const root = resolve(project, '..');
const baselinePath = join(project, 'baseline', 'simulator.txt');

const options = {
  release: false,
  device: false,
  runtime: 'source',
  updateBaseline: false,
  markMissingOptional: false,
  noBaseline: false,
  timeoutMinutes: 25,
  fromLog: /** @type {string | null} */ (null),
  steps: /** @type {string | null} */ (null),
};
for (const arg of process.argv.slice(2)) {
  if (arg === '--release') options.release = true;
  else if (arg === '--device') options.device = true;
  else if (arg.startsWith('--runtime=')) options.runtime = arg.slice('--runtime='.length);
  else if (arg === '--update-baseline') options.updateBaseline = true;
  else if (arg === '--mark-missing-optional') options.markMissingOptional = true;
  else if (arg === '--no-baseline') options.noBaseline = true;
  else if (arg.startsWith('--timeout=')) options.timeoutMinutes = Number(arg.slice('--timeout='.length));
  else if (arg.startsWith('--from-log=')) options.fromLog = resolve(arg.slice('--from-log='.length));
  else if (arg.startsWith('--steps=')) options.steps = arg.slice('--steps='.length);
  else { console.error('unknown option ' + arg); process.exit(2); }
}
if (!['source', 'framework'].includes(options.runtime)) {
  console.error('--runtime must be source or framework, got ' + options.runtime);
  process.exit(2);
}
if (!Number.isFinite(options.timeoutMinutes) || options.timeoutMinutes <= 0) {
  console.error('--timeout needs a number of minutes greater than 0');
  process.exit(2);
}
if (options.device && options.updateBaseline) {
  console.error('--device and --update-baseline cannot be used together: the baseline is recorded on the simulator');
  process.exit(2);
}
if (options.markMissingOptional && !options.updateBaseline) {
  console.error('--mark-missing-optional must be used with --update-baseline');
  process.exit(2);
}

// Which steps to run only: an array of full names; null runs them all
/** @type {string[] | null} */
let steps = null;
if (options.steps !== null) {
  if (options.updateBaseline) {
    console.error('--steps and --update-baseline cannot be used together: the baseline must be recorded from a full run');
    process.exit(2);
  }
  const known = knownSteps(readFileSync(join(project, 'src', 'main.js'), 'utf8'));
  const resolved = resolveSteps(options.steps, known);
  if (resolved.unknown.length > 0 || resolved.steps.length === 0) {
    console.error(resolved.unknown.length > 0
      ? 'no such step: ' + resolved.unknown.join(', ')
      : '--steps needs step names');
    console.error('available: ' + known.map((name) => name[4].toLowerCase() + name.slice(5)).join(' '));
    process.exit(2);
  }
  steps = resolved.steps;
}

const label = (options.device ? 'device-' : '') + (options.release ? 'release' : 'debug') +
              (options.runtime === 'framework' ? '-framework' : '') +
              // A run of only some steps is saved separately, without overwriting the log and
              // result of the full run
              (steps !== null ? '-steps' : '');
const outDir = join(project, 'build');
mkdirSync(outDir, { recursive: true });
const logPath = options.fromLog ?? join(outDir, 'verify-' + label + '.log');
const resultPath = join(outDir, 'verify-' + label + '.json');

/**
 * Launches and waits for the done marker. Returns how this run ended.
 * @returns {Promise<import('./lib/report.mjs').Exit>}
 */
function run() {
  return new Promise((done) => {
    const script = options.device ? 'ios/scripts/run-device.sh' : 'ios/scripts/run-sim.sh';
    const args = [script, 'acceptance', '--runtime=' + options.runtime];
    if (options.release) args.push('--release');
    writeFileSync(logPath, '');
    // detached: it gets its own process group, so that when it ends the xcodebuild and simctl
    // inside stop with it.
    // Which steps to run is written into the build when bundling: run-sim.sh bundles anew every
    // time, and this parameter is passed on to the bundler
    const env = { ...process.env };
    delete env.NACRE_ESBUILD_ARGS;
    const defines = [];
    if (steps !== null) defines.push('--define:globalThis.__NACRE_STEPS__="' + steps.join(',') + '"');
    // Real iPhone: the test server's address becomes the Mac's address on the LAN
    // (src/test-server-config.js)
    const lan = deviceLan(options);
    if (lan !== null) {
      defines.push('--define:globalThis.__NACRE_TEST_SERVER_ORIGIN__="http://' + lan + ':' + TEST_SERVER_PORT + '"');
    }
    if (defines.length > 0) env.NACRE_ESBUILD_ARGS = defines.join(' ');
    const child = spawn('bash', args, { cwd: root, detached: true, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let launched = false;   // Seeing the runtime's first line of output means the App has started
    let sawDone = false;
    let settled = false;
    let asserts = 0;
    let tail = '';
    const started = Date.now();

    /** @param {import('./lib/report.mjs').Exit} exit */
    const finish = (exit) => {
      if (settled) return;
      settled = true;
      clearTimeout(deadline);
      clearInterval(progress);
      try { process.kill(-(/** @type {number} */ (child.pid)), 'SIGTERM'); } catch { /* already exited */ }
      // The App on a real device needs no separate stop: --terminate-existing stops it when the
      // next run launches
      if (options.device) { done(exit); return; }
      // The App itself is still running in the simulator; stop it so the next run starts from a
      // clean state
      const bundleId = JSON.parse(readFileSync(join(project, 'nacre.config.json'), 'utf8')).bundleId;
      spawnSync('xcrun', ['simctl', 'terminate', process.env.NACRE_SIM || 'booted', bundleId],
                { stdio: 'ignore' });
      done(exit);
    };

    // The log stores the bytes as they came. A piece of data may end exactly in the middle of a
    // Chinese character: if it were turned into a string before being stored, the two halves of
    // that character would each become garbage and the assertion names would no longer match the
    // baseline (this was seen: three names in one run were mangled and reported as "three missing,
    // three unknown").
    // The copy read line by line uses a StringDecoder, which keeps half a character for the next
    // piece
    const decoders = new Map();
    /** @param {Buffer} chunk @param {'out' | 'err'} from */
    const onData = (chunk, from) => {
      writeFileSync(logPath, chunk, { flag: 'a' });
      if (!decoders.has(from)) decoders.set(from, new StringDecoder('utf8'));
      const text = decoders.get(from).write(chunk);
      const lines = (tail + text).split('\n');
      tail = /** @type {string} */ (lines.pop());
      for (const line of lines) {
        if (!launched && (line.startsWith('[JS]') || line.startsWith('[nacre]'))) {
          launched = true;
          console.log('App started after ' + Math.round((Date.now() - started) / 1000) + ' s (build and install)');
        }
        if (/^(\[JS\]\[[a-z]+\] ?)?\s*[✓✗] /.test(line)) asserts++;
        if (line.includes('[acceptance] done ')) sawDone = true;
      }
      // Wait a little after the done marker so the rest of the output from the same tick is written
      if (sawDone) setTimeout(() => finish('done'), 500);
    };
    child.stdout.on('data', (chunk) => onData(chunk, 'out'));
    child.stderr.on('data', (chunk) => onData(chunk, 'err'));
    child.on('exit', () => {
      // Leave a little time for the remaining output in the pipes to arrive before concluding
      setTimeout(() => finish(sawDone ? 'done' : launched ? 'exited' : 'build-failed'), 300);
    });
    const deadline = setTimeout(() => finish('timeout'), options.timeoutMinutes * 60 * 1000);
    const progress = setInterval(() => {
      if (launched) console.log('  ... ' + asserts + ' assertions so far');
    }, 60 * 1000);
  });
}

console.log('Acceptance: ' + (options.device ? 'real device, ' : '') + (options.release ? 'Release' : 'Debug') +
            ', runtime ' + options.runtime +
            (options.fromLog ? ' (judging an existing log only)' : ''));
if (steps !== null) {
  console.log('Running only these steps: ' + steps.join(', ') + ' (plus the window-creation step and the top-level parts of the entry file; no baseline comparison)');
}
/** @type {import('./lib/report.mjs').Exit} */
let exit;
if (options.fromLog) {
  if (!existsSync(logPath)) { console.error('log not found: ' + logPath); process.exit(2); }
  exit = /\[acceptance\] done /.test(readFileSync(logPath, 'utf8')) ? 'done' : 'exited';
} else {
  // The streaming-response step needs a local server (scripts/test-server.mjs) that can control
  // when each chunk is sent. Without the server that step reports itself as unverified and skips
  // entirely, its assertions do not appear and the baseline reports a whole batch as missing, so it
  // is started here for it. If the port is taken, most likely one is already running, so that one
  // is used
  /** @type {import('node:http').Server | null} */
  let testServer = null;
  try {
    // A real iPhone connects over the LAN: listen on all addresses. If the Android acceptance tests
    // are running at that moment and already hold the local port, this cannot start, and the iPhone
    // cannot reach that one either (it listens only locally), so that step is skipped as before
    testServer = await startTestServer({ quiet: true, host: deviceLan(options) !== null ? '0.0.0.0' : undefined });
  } catch (err) {
    console.log('did not start a separate local test server: ' + (err instanceof Error ? err.message : String(err)));
  }
  exit = await run();
  if (testServer !== null) testServer.close();
}

const parsed = parseLog(readFileSync(logPath, 'utf8'));
const hasBaseline = existsSync(baselinePath);
const useBaseline = !options.noBaseline && !options.device && !options.updateBaseline && hasBaseline && steps === null;
const baseline = hasBaseline ? parseBaseline(readFileSync(baselinePath, 'utf8')) : null;
const verdict = judge({ parsed, baseline: useBaseline ? baseline : null, exit, steps });

console.log('');
console.log(parsed.passed + ' passed, ' + parsed.failed + ' failed, ' +
            parsed.unverified.length + ' unverified');
for (const line of parsed.unverified) console.log('  ! ' + line.slice(0, 150));
if (!options.noBaseline && !options.device && !options.updateBaseline && !hasBaseline && steps === null) {
  console.log('no baseline yet (' + baselinePath + '); the assertion list was not compared in this run');
}

if (options.updateBaseline) {
  if (verdict.ok) {
    const next = updateBaseline(parsed.names, baseline ?? { required: new Set(), optional: new Set() },
                                { markMissingOptional: options.markMissingOptional });
    mkdirSync(dirname(baselinePath), { recursive: true });
    writeFileSync(baselinePath, formatBaseline(next));
    console.log('Baseline updated: ' + next.required.size + ' required, ' + next.optional.size + ' optional');
    // Ones that were required but did not appear on this run are by default taken as "that
    // assertion was deleted" and removed from the baseline. If a group of checks actually reported
    // unverified on this run, removing them is wrong, so they are listed by name where people can
    // see them. In that case --mark-missing-optional should be added
    if (baseline !== null && !options.markMissingOptional) {
      const dropped = [...baseline.required].filter((name) => !parsed.names.has(name)).sort();
      if (dropped.length > 0) {
        console.log('Removed ' + dropped.length + ' from the baseline (missing from this run). If they were not deleted assertions ' +
                    'but come from a group of checks that reported unverified in this run, redo the run with --mark-missing-optional:');
        for (const name of dropped.slice(0, 40)) console.log('    ' + name);
        if (dropped.length > 40) console.log('    ... and ' + (dropped.length - 40) + ' more');
      }
    }
  } else {
    console.log('Baseline not updated: this run did not pass');
  }
}

writeFileSync(resultPath, JSON.stringify({
  ok: verdict.ok,
  exit,
  configuration: options.release ? 'Release' : 'Debug',
  device: options.device,
  runtime: options.runtime,
  steps,
  passed: parsed.passed,
  failed: parsed.failed,
  unverified: parsed.unverified,
  failures: parsed.failures,
  done: parsed.done,
  baseline: { compared: useBaseline, missing: verdict.missing, unknown: verdict.unknown },
  reasons: verdict.reasons,
  log: logPath,
}, null, 2) + '\n');

console.log('');
if (verdict.ok) {
  console.log(steps === null ? 'Acceptance passed' : 'These steps passed (not a full run)');
} else {
  console.log('Acceptance failed:');
  for (const reason of verdict.reasons) console.log('  - ' + reason);
}
console.log('Log ' + logPath);
console.log('Result ' + resultPath);
process.exit(verdict.ok ? 0 : 1);
