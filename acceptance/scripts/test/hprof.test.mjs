// Tests for counting instances in the heap (scripts/lib/hprof.mjs) and for the test server's /heap.
// The heap files are assembled here in hprof format; /heap uses a fake adb (a Node script) in place
// of the phone.
//
//   cd acceptance && npm test
import assert from 'node:assert/strict';
import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { countInstances } from '../lib/hprof.mjs';
import { startTestServer } from '../test-server.mjs';

// ---- Assemble an hprof ----

/** @param {number} idSize */
function writer(idSize) {
  /** @type {Buffer[]} */
  const parts = [];
  const w = {
    u1: (v) => { parts.push(Buffer.from([v])); return w; },
    u2: (v) => { const b = Buffer.alloc(2); b.writeUInt16BE(v); parts.push(b); return w; },
    u4: (v) => { const b = Buffer.alloc(4); b.writeUInt32BE(v); parts.push(b); return w; },
    u8: (v) => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(v)); parts.push(b); return w; },
    id: (v) => (idSize === 4 ? w.u4(v) : w.u8(v)),
    bytes: (b) => { parts.push(Buffer.from(b)); return w; },
    done: () => Buffer.concat(parts),
  };
  return w;
}

/**
 * @param {number} idSize
 * @param {(w: ReturnType<typeof writer>) => void} top Top-level records (strings, loaded classes)
 * @param {(w: ReturnType<typeof writer>) => void} heap Sub-records within one heap segment
 */
function hprof(idSize, top, heap) {
  const record = (tag, body) => writer(idSize).u1(tag).u4(0).u4(body.length).bytes(body).done();
  const strings = writer(idSize);
  top(strings);
  const h = writer(idSize);
  heap(h);
  const heapBody = h.done();
  return Buffer.concat([
    Buffer.from('JAVA PROFILE 1.0.3\0', 'latin1'),
    writer(idSize).u4(idSize).u8(0).done(),
    strings.done(),
    record(0x1c, heapBody),
    record(0x2c, Buffer.alloc(0)),   // HEAP DUMP END
  ]);
}

/** A STRING record */
function string(w, idSize, id, text) {
  const body = Buffer.from(text, 'utf8');
  w.u1(0x01).u4(0).u4(idSize + body.length).id(id).bytes(body);
}

/** A LOAD CLASS record */
function loadClass(w, idSize, classId, nameId) {
  w.u1(0x02).u4(0).u4(4 + idSize + 4 + idSize).u4(1).id(classId).u4(0).id(nameId);
}

/**
 * CLASS DUMP: one constant pool entry, two static fields (a reference, a long), two instance fields
 * @param {ReturnType<typeof writer>} w
 */
function classDump(w, classId, superId) {
  w.u1(0x20).id(classId).u4(0).id(superId).id(0).id(0).id(0).id(0).id(0).u4(8);
  w.u2(1).u2(0).u1(10).u4(7);                          // constant pool: int
  w.u2(2).id(901).u1(2).id(0).id(902).u1(11).u8(5);     // static: reference, long
  w.u2(2).id(903).u1(10).id(904).u1(2);                // instance fields: int, reference
}

/** INSTANCE DUMP, with n bytes of field values */
function instance(w, objId, classId, n = 8) {
  w.u1(0x21).id(objId).u4(0).id(classId).u4(n).bytes(Buffer.alloc(n));
}

// Classes: 1 Object <- 2 NacreActivity <- 3 MainActivity; 4 TextView (unrelated)
const NAMES = { 11: 'java.lang.Object', 12: 'nacre.runtime.NacreActivity', 13: 'nacre/shell/MainActivity',
                14: 'android.widget.TextView' };

/** @param {number} idSize */
function sample(idSize) {
  return hprof(idSize, (w) => {
    for (const [id, text] of Object.entries(NAMES)) string(w, idSize, Number(id), text);
    loadClass(w, idSize, 1, 11);
    loadClass(w, idSize, 2, 12);
    loadClass(w, idSize, 3, 13);
    loadClass(w, idSize, 4, 14);
  }, (w) => {
    // A few of Android's own record types mixed in
    w.u1(0xfe).u4(0x41).id(500);                // HEAP DUMP INFO
    w.u1(0x89).id(600);                         // ROOT INTERNED STRING
    w.u1(0x8e).id(601).u4(0).u4(0);             // ROOT JNI MONITOR
    w.u1(0x01).id(602).id(603);                 // ROOT JNI GLOBAL
    w.u1(0x03).id(604).u4(0).u4(0);             // ROOT JAVA FRAME
    classDump(w, 1, 0);
    classDump(w, 2, 1);
    classDump(w, 3, 2);
    classDump(w, 4, 1);
    instance(w, 100, 3);                        // two MainActivity
    instance(w, 101, 3, 12);
    instance(w, 102, 2);                        // one NacreActivity itself
    instance(w, 103, 4);                        // three TextView
    instance(w, 104, 4);
    instance(w, 105, 4, 0);
    w.u1(0xc3).id(700).u4(0).u4(16).u1(8);      // PRIMITIVE ARRAY NODATA
    w.u1(0x22).id(701).u4(0).u4(2).id(1).id(100).id(101);   // Object[2]
    w.u1(0x23).id(702).u4(0).u4(3).u1(9).u2(1).u2(2).u2(3); // short[3]
    w.u1(0x90).id(703);                         // ROOT UNREACHABLE
  });
}

test('counts instances of a class and its subclasses, not of unrelated classes', () => {
  const buf = sample(4);
  assert.equal(countInstances(buf, 'nacre.runtime.NacreActivity'), 3);
  assert.equal(countInstances(buf, 'nacre.shell.MainActivity'), 2);
  assert.equal(countInstances(buf, 'android.widget.TextView'), 3);
  assert.equal(countInstances(buf, 'java.lang.Object'), 6);
});

test('accepts class names written with slashes; 0 for a class that is not there', () => {
  const buf = sample(4);
  assert.equal(countInstances(buf, 'nacre/runtime/NacreActivity'), 3);
  assert.equal(countInstances(buf, 'nacre.shell.Nothing'), 0);
});

test('handles 8-byte ids', () => {
  assert.equal(countInstances(sample(8), 'nacre.runtime.NacreActivity'), 3);
});

test('throws on data that is not hprof, unknown subrecords and truncated files', () => {
  assert.throws(() => countInstances(Buffer.from('hello\0world'), 'x.Y'), /not an hprof/);
  const unknown = hprof(4, () => {}, (w) => { w.u1(0x77).id(1); });
  assert.throws(() => countInstances(unknown, 'x.Y'), /unknown heap dump tag 0x77/);
  const full = sample(4);
  assert.throws(() => countInstances(full.subarray(0, full.length - 20), 'x.Y'), /truncated/);
});

// ---- /heap ----

/**
 * Writes a fake adb: understands run-as, am dumpheap, stat, pull and rm, and treats the hprof file
 * as the dumped heap
 * @param {string} dir
 * @param {{ debuggable: boolean, hprofPath: string, log: string }} o
 */
async function fakeAdb(dir, o) {
  const file = path.join(dir, 'adb');
  await writeFile(file, `#!/usr/bin/env node
const fs = require('node:fs');
const args = process.argv.slice(2);
fs.appendFileSync(${JSON.stringify(o.log)}, args.join(' ') + '\\n');
if (args[0] === 'shell' && args[1] === 'run-as') {
  if (${o.debuggable}) process.exit(0);
  process.stderr.write('run-as: package not debuggable: ' + args[2] + '\\n');
  process.exit(1);
}
if (args[0] === 'shell' && args[1] === 'stat') {
  process.stdout.write(String(fs.statSync(${JSON.stringify(o.hprofPath)}).size) + '\\n');
  process.exit(0);
}
if (args[0] === 'pull') {
  fs.copyFileSync(${JSON.stringify(o.hprofPath)}, args[2]);
  process.exit(0);
}
process.exit(0);
`);
  await chmod(file, 0o755);
  return file;
}

/** Starts a server that uses the fake adb, and closes it afterwards */
async function withHeapServer(debuggable, run) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'nacre-heap-test-'));
  try {
    const hprofPath = path.join(dir, 'sample.hprof');
    await writeFile(hprofPath, sample(4));
    const log = path.join(dir, 'log.txt');
    await writeFile(log, '');
    const adb = await fakeAdb(dir, { debuggable, hprofPath, log });
    const server = await startTestServer({ port: 0, quiet: true, adb });
    try {
      await run('http://127.0.0.1:' + server.address().port, log);
    } finally {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test('/heap: for a debuggable package, collects garbage, then dumps the heap and counts instances of the class and its subclasses', async () => {
  await withHeapServer(true, async (origin, log) => {
    const res = await fetch(origin + '/heap?package=com.test.test&class=nacre.runtime.NacreActivity');
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { debuggable: true, count: 3 });
    const calls = (await import('node:fs')).readFileSync(log, 'utf8');
    assert.match(calls, /^shell am dumpheap -g com\.test\.test \/data\/local\/tmp\/nacre-heap-\S+\.hprof$/m);
    assert.match(calls, /^pull \/data\/local\/tmp\/nacre-heap-\S+\.hprof /m);
  });
});

test('/heap: a package that is not debuggable (Release) is not dumped, the response is debuggable: false', async () => {
  await withHeapServer(false, async (origin, log) => {
    const res = await fetch(origin + '/heap?package=com.test.test&class=nacre.runtime.NacreActivity');
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { debuggable: false });
    const calls = (await import('node:fs')).readFileSync(log, 'utf8');
    assert.doesNotMatch(calls, /dumpheap/);
  });
});

test('/heap: 400 for bad parameters, 405 for HEAD, 503 when the adb location is unknown', async () => {
  await withHeapServer(true, async (origin) => {
    assert.equal((await fetch(origin + '/heap?class=a.B')).status, 400);
    assert.equal((await fetch(origin + '/heap?package=com.test.test')).status, 400);
    assert.equal((await fetch(origin + '/heap?package=com;rm&class=a.B')).status, 400);
    assert.equal((await fetch(origin + '/heap?package=com.test.test&class=Activity')).status, 400);
    assert.equal((await fetch(origin + '/heap?package=com.test.test&class=a.B', { method: 'HEAD' })).status, 405);
  });
  const server = await startTestServer({ port: 0, quiet: true, adb: null });
  try {
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/heap?package=com.test.test&class=a.B');
    assert.equal(res.status, 503);
    assert.match((await res.json()).error, /NACRE_ADB/);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});
