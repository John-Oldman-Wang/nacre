// Takes a Java heap dump of an App on the connected Android phone and counts the instances of a
// class (subclasses included).
// Used by the test server's /heap (scripts/test-server.mjs) to check whether the old activity was
// released after it was destroyed.
//
// Only debuggable packages can be dumped: the system does not allow it for Release packages; in
// that case nothing is dumped and the caller is told so.
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { countInstances } from './hprof.mjs';

const execFileAsync = promisify(execFile);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Where adb is: the NACRE_ADB environment variable, otherwise platform-tools/adb under
 * ANDROID_HOME. null if neither exists
 * @param {NodeJS.ProcessEnv} env
 * @returns {string | null}
 */
export function findAdb(env = process.env) {
  if (env.NACRE_ADB) return env.NACRE_ADB;
  if (env.ANDROID_HOME) return path.join(env.ANDROID_HOME, 'platform-tools', 'adb');
  return null;
}

let serial = 0;

/**
 * @param {string} adb Path to adb
 * @param {string} pkg Package name
 * @param {string} className Fully qualified class name
 * @returns {Promise<{ debuggable: false } | { debuggable: true, count: number }>}
 */
export async function countOnDevice(adb, pkg, className) {
  const run = (args, timeout = 60000) => execFileAsync(adb, args, { timeout, maxBuffer: 16 << 20 });

  // run-as only succeeds for debuggable packages, which tells Debug and Release apart
  try {
    await run(['shell', 'run-as', pkg, 'true']);
  } catch (err) {
    const e = /** @type {{ stdout?: string, stderr?: string, message: string }} */ (err);
    const text = (String(e.stdout ?? '') + String(e.stderr ?? '')).trim();
    if (/not debuggable/i.test(text)) return { debuggable: false };
    throw new Error('adb shell run-as ' + pkg + ' failed: ' + (text || e.message));
  }

  const remote = '/data/local/tmp/nacre-heap-' + process.pid + '-' + (++serial) + '.hprof';
  const dir = await mkdtemp(path.join(os.tmpdir(), 'nacre-heap-'));
  try {
    await run(['shell', 'rm', '-f', remote]);
    // -g: have Java collect garbage once before dumping, so the dump only holds what someone still
    // holds
    await run(['shell', 'am', 'dumpheap', '-g', pkg, remote], 120000);
    // On older systems am dumpheap returns before the dump is finished: wait until the file size
    // stops changing
    let last = -1;
    for (let i = 0; i < 120; i++) {
      const { stdout } = await run(['shell', 'stat', '-c', '%s', remote]).catch(() => ({ stdout: '' }));
      const size = Number(String(stdout).trim());
      if (Number.isInteger(size) && size > 0 && size === last) break;
      last = Number.isInteger(size) ? size : -1;
      await sleep(500);
    }
    const local = path.join(dir, 'heap.hprof');
    await run(['pull', remote, local], 120000);
    return { debuggable: true, count: countInstances(await readFile(local), className) };
  } finally {
    await run(['shell', 'rm', '-f', remote]).catch(() => {});
    await rm(dir, { recursive: true, force: true });
  }
}
