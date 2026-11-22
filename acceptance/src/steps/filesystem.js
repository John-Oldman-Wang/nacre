// File I/O: application.fileSystem. Everything is a Promise.
//
// Two things no other assertion can stand in for:
//   - **Across processes**: the first run writes a file, the second launch reads it
//   - **Not blocking the main thread**: start a large write, and a timer queued right after it must
//     run first

import { assert } from '../support.js';

/**
 * @param {string} label
 * @param {() => Promise<unknown>} fn
 * @param {string} expectedName
 */
async function rejects(label, fn, expectedName) {
  try {
    await fn();
    assert(label, '没有 reject', '以 ' + expectedName + ' reject');
  } catch (err) {
    const e = /** @type {any} */ (err);
    assert(label, e.name, expectedName);
    // Every meaning the Web has a name for is a DOMException; TypeError is still TypeError
    if (expectedName !== 'TypeError') assert(label + '：是 DOMException', e instanceof DOMException, true);
  }
}

export function stepFileSystem() {
  console.log('--- 文件读写 ---');
  const fs = application.fileSystem;

  assert('两次读回来是同一个包装', application.fileSystem === fs, true);
  assert('它是 FileSystem', fs instanceof FileSystem, true);

  // All four directory constants are absolute paths, and all different
  const dirs = [fs.documents, fs.caches, fs.applicationSupport, fs.temporary];
  assert('四个目录都是绝对路径', dirs.every((d) => d.startsWith('/')), true);
  assert('四个目录互不相同', new Set(dirs).size, 4);
  assert('末尾不带斜杠', dirs.every((d) => !d.endsWith('/')), true);

  // Paths are validated on the JS side and throw synchronously instead of rejecting: a wrong
  // argument shouldn't wait until the next turn to be noticed
  try {
    // @ts-expect-error deliberately the wrong type
    fs.readText(42);
    console.log('  ✗ 非字符串路径居然通过了');
  } catch (err) {
    assert('非字符串路径同步抛',
           err instanceof Error && err.message.includes('path must be a non-empty string'),
           true);
  }

  const base = fs.documents + '/nacre-test';

  (async () => {
    // ---- Text: write, read, modify, delete ----
    await fs.remove(base).catch(() => {});      // left over from the previous run
    await fs.makeDirectory(base + '/深/一层');   // intermediate directories are created automatically
    assert('建完目录就存在', await fs.exists(base + '/深/一层'), true);
    await fs.makeDirectory(base + '/深/一层');   // no error if it already exists
    assert('重复建不报错', await fs.exists(base + '/深/一层'), true);

    const textPath = base + '/notes.txt';
    await fs.writeText(textPath, '你好 Nacre');
    assert('写完就存在', await fs.exists(textPath), true);
    assert('读回来一致', await fs.readText(textPath), '你好 Nacre');
    await fs.writeText(textPath, '改过了');
    assert('覆盖写', await fs.readText(textPath), '改过了');

    // ---- stat's size must match the real byte count ----
    const info = await fs.stat(textPath);
    const bytes = utf8Length('改过了');
    assert('stat.size 和实际字节数一致', info.size, bytes);
    assert('文件不是目录', info.isDirectory, false);
    assert('stat.modified 是个像样的时间戳', info.modified > 1700000000000, true);
    assert('目录的 isDirectory 为真', (await fs.stat(base)).isDirectory, true);

    // ---- Binary: Blob in, ArrayBuffer out ----
    const binPath = base + '/bytes.bin';
    const payload = new Uint8Array([0, 1, 2, 253, 254, 255]);
    await fs.writeBytes(binPath, new Blob([payload]));
    const back = new Uint8Array(await fs.readBytes(binPath));
    assert('二进制长度一致', back.length, payload.length);
    assert('二进制内容一致', back.join(','), payload.join(','));
    assert('二进制的 stat.size', (await fs.stat(binPath)).size, 6);

    // ---- Directory listing ----
    const names = await fs.readDirectory(base);
    assert('列目录只给名字不含路径', names.every((n) => !n.includes('/')), true);
    assert('列出来的东西齐了', names.slice().sort().join(','), 'bytes.bin,notes.txt,深');

    // ---- Moving and copying ----
    await fs.copy(textPath, base + '/copy.txt');
    assert('拷贝出来的内容一样', await fs.readText(base + '/copy.txt'), '改过了');
    await fs.move(base + '/copy.txt', base + '/moved.txt');
    assert('移走之后原处没了', await fs.exists(base + '/copy.txt'), false);
    assert('新处有了', await fs.readText(base + '/moved.txt'), '改过了');

    // ---- Error categories ----
    await rejects('读不存在的文件', () => fs.readText(base + '/没有这个.txt'),
                  'NotFoundError');
    await rejects('stat 不存在的文件', () => fs.stat(base + '/没有这个.txt'),
                  'NotFoundError');
    await rejects('列不存在的目录', () => fs.readDirectory(base + '/没有这个目录'),
                  'NotFoundError');
    try {
      await fs.readText(base + '/没有这个.txt');
    } catch (err) {
      const e = /** @type {any} */ (err);
      assert('错误是 DOMException', e instanceof DOMException, true);
      assert('错误的 code 是 Web 的老数字码 8', e.code, 8);
      assert('系统的原值在 cause 上：domain', e.cause && e.cause.domain, 'NSCocoaErrorDomain');
      assert('系统的原值在 cause 上：code 是数', typeof (e.cause && e.cause.code), 'number');
      assert('错误自己不再挂 domain', 'domain' in e, false);
      console.log('  实测：读不存在的文件 cause.code = ' + (e.cause && e.cause.code) + '，message = ' +
                  String(e.message).slice(0, 40) + '…');
    }

    // ---- Not blocking the main thread ----
    // A write of about 4 MB. A timer is queued right after it starts: if the write ran on the main
    // thread, the timer would have to wait for it to finish; only if it's dispatched to a
    // background queue can the timer run first.
    //
    // But this only **holds one way**: running first proves the heavy work is in the background,
    // not running first proves nothing. The order isn't under our control: a timer added in this
    // turn waits for the next pump by design (seq >= limit in Engine.cpp), and no wake-up is
    // scheduled while the pump runs, so if other callbacks occupy the main thread meanwhile, the
    // background write's resolution can get into the main queue first. So not running first reports
    // unverified, the same rule as the ownership mirror's control group and the two soft keyboard
    // checks
    const big = new Uint8Array(4 * 1024 * 1024);
    let timerRan = false;
    const started = Date.now();
    const writing = fs.writeBytes(base + '/big.bin', new Blob([big]));
    setTimeout(() => { timerRan = true; }, 0);
    await writing;
    if (timerRan) {
      assert('大写入期间定时器照常跑（重活不在主线程）', timerRan, true);
    } else {
      console.log('  ! 写入的兑现排在了 0 ms 定时器前面（await 用了 ' +
                  (Date.now() - started) + ' ms），顺序控制不了，这一条未验证');
    }
    assert('大文件的 size 对', (await fs.stat(base + '/big.bin')).size, big.length);
    await fs.remove(base + '/big.bin');

    // ---- Measured: how long Blob construction and the write each take ----
    // The one above can only say "not on the main thread", not how expensive each part is. Measure
    // three parts:
    //   construct   new Blob([big])     synchronous on the main thread: a real 4 MB memcpy
    //                                   (the bytes must leave the V8 heap; GC moves backing stores)
    //   start       fs.writeBytes(...)  only takes a pointer + dispatch_async; should be near 0
    //   end to end  await               includes queuing, background I/O, and queuing the
    //                                   resolution back on the main queue
    // Date.now() only has millisecond precision (performance.now() isn't exposed yet), so repeat
    // and average
    const mb = big.length / (1024 * 1024);
    const blobRounds = 5;
    const blobStart = Date.now();
    for (let i = 0; i < blobRounds; i++) new Blob([big]);
    const blobMs = (Date.now() - blobStart) / blobRounds;
    console.log('  ✓ new Blob([' + mb + ' MB]) 平均 ' + blobMs.toFixed(1) +
                ' ms（' + (blobMs > 0 ? (mb / blobMs * 1000).toFixed(0) : '>' +
                (mb * 1000).toFixed(0)) + ' MB/s）');

    const benchPath = base + '/bench.bin';
    const blob = new Blob([big]);
    const writeRounds = 3;
    let syncTotal = 0;
    let endTotal = 0;
    for (let i = 0; i < writeRounds; i++) {
      const t0 = Date.now();
      const writeBench = fs.writeBytes(benchPath, blob);
      const t1 = Date.now();
      await writeBench;
      syncTotal += t1 - t0;
      endTotal += Date.now() - t0;
    }
    console.log('  ✓ writeBytes 发起平均 ' + (syncTotal / writeRounds).toFixed(1) +
                ' ms，端到端平均 ' + (endTotal / writeRounds).toFixed(1) +
                ' ms（' + writeRounds + ' 次 ' + mb + ' MB 串行，端到端含排队）');
    await fs.remove(benchPath);

    // ---- Recursive delete ----
    await fs.remove(base);
    assert('目录连里面的东西一起删掉了', await fs.exists(base), false);

    // ---- Across processes: only this proves it really reached the disk ----
    const marker = fs.documents + '/launches.txt';
    const previous = (await fs.exists(marker)) ? await fs.readText(marker) : '';
    const runs = previous.split(',').filter(Boolean).length + 1;
    await fs.writeText(marker, previous ? previous + ',' + runs : '1');
    console.log('  ✓ 文件记到的启动次数 = ' + runs +
                (runs > 1 ? '（上一次写的文件还在，确实落盘了）'
                          : '（再跑一次 run-sim.sh 应该看到 2）'));
    console.log('--- 文件读写：以上异步断言跑完 ---');
  })();
}

/** UTF-8 byte count. The runtime has no TextEncoder, so count it ourselves */
function utf8Length(/** @type {string} */ text) {
  let n = 0;
  for (const ch of text) {
    const c = /** @type {number} */ (ch.codePointAt(0));
    n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
  }
  return n;
}
