// Keychain: application.keychain. Everything is a Promise.
//
// What really sets it apart from the previous two steps is that **security semantics are part of
// the API**: accessible decides when the stored item can be read and whether it survives a move to
// a new device, and it can't be changed once stored.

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
    assert(label, /** @type {any} */ (err).name, expectedName);
    // Every meaning the Web has a name for is a DOMException; TypeError is still TypeError
    if (expectedName !== 'TypeError') assert(label + '：是 DOMException', err instanceof DOMException, true);
  }
}

export function stepKeychain() {
  console.log('--- Keychain ---');
  const kc = application.keychain;

  assert('两次读回来是同一个包装', application.keychain === kc, true);
  assert('它是 Keychain', kc instanceof Keychain, true);

  // application.keychain isn't a member of Application itself: Keychain is a capability split out
  // of the core, and this getter is attached to the prototype by the capability package's own part
  // (present only when installed).
  // It must look the same as a getter written in the class body: non-enumerable, no setter.
  const desc = Object.getOwnPropertyDescriptor(Application.prototype, 'keychain');
  assert('application.keychain 是能力包挂在原型上的取值器',
         desc !== undefined && typeof desc.get === 'function', true);
  assert('它没有 setter、不可枚举',
         desc !== undefined && desc.set === undefined && desc.enumerable === false, true);
  assert('不在 application 自己身上（在原型上）',
         Object.prototype.hasOwnProperty.call(application, 'keychain'), false);

  // Arguments are validated on the JS side and throw synchronously, rather than rejecting
  try {
    // @ts-expect-error deliberately the wrong type
    kc.get(42);
    console.log('  ✗ 非字符串 key 居然通过了');
  } catch (err) {
    assert('非字符串 key 同步抛',
           err instanceof Error && err.message.includes('key must be a non-empty string'),
           true);
  }
  try {
    // @ts-expect-error deliberately the wrong type
    kc.set('k', 123);
    console.log('  ✗ 非字符串值居然通过了');
  } catch (err) {
    assert('非字符串值同步抛',
           err instanceof Error && err.message.includes('use setBytes for binary'), true);
  }

  (async () => {
    // The cross-process value must be read before clear, or we'd clear it ourselves
    const previousRuns = await kc.get('runs');

    await kc.clear();
    assert('clear 之后一个键都没有', (await kc.keys()).length, 0);

    // ---- Round trip ----
    assert('没有的键给 null，不 reject', await kc.get('token'), null);
    assert('没有的键 has 为假', await kc.has('token'), false);
    await kc.set('token', 'abc-123');
    assert('读回来一致', await kc.get('token'), 'abc-123');
    assert('写完 has 为真', await kc.has('token'), true);
    await kc.set('token', '换一个');
    assert('覆盖写同一个键（内部走 update）', await kc.get('token'), '换一个');

    // ---- Delete ----
    await kc.remove('token');
    assert('删掉之后 get 给 null', await kc.get('token'), null);
    await kc.remove('token');   // it wasn't there to begin with
    assert('删不存在的键也算成功', await kc.has('token'), false);

    // ---- keys ----
    await kc.set('a', '1');
    await kc.set('b', '2');
    assert('keys 列得出来', (await kc.keys()).slice().sort().join(','), 'a,b');

    // ---- Binary ----
    const payload = new Uint8Array([0, 1, 2, 253, 254, 255]);
    await kc.setBytes('bin', new Blob([payload]));
    const back = new Uint8Array(/** @type {ArrayBuffer} */ (await kc.getBytes('bin')));
    assert('二进制往返一致', back.join(','), payload.join(','));
    assert('没有的键 getBytes 也给 null', await kc.getBytes('没有这个'), null);

    // ---- All five access levels can be written ----
    /** @type {KeychainAccessible[]} */
    const levels = ['whenUnlocked', 'whenUnlockedThisDeviceOnly', 'afterFirstUnlock',
                    'afterFirstUnlockThisDeviceOnly', 'whenPasscodeSetThisDeviceOnly'];
    let written = 0;
    for (const accessible of levels) {
      try {
        await kc.set('lvl-' + accessible, 'x', { accessible });
        if (await kc.get('lvl-' + accessible) === 'x') written++;
        await kc.remove('lvl-' + accessible);
      } catch (err) {
        // whenPasscodeSetThisDeviceOnly fails on a device without a passcode; that's expected
        console.log('  ! ' + accessible + ' 写不进去：' +
                    String(/** @type {any} */ (err).message).slice(0, 50));
      }
    }
    console.log('  实测：五个访问级别里写得进去的有 ' + written + ' 个');
    assert('至少前四个访问级别可用', written >= 4, true);

    // ---- An unrecognized access level: rejects, and the error message must list the valid values
    // ----
    await rejects('认不出的访问级别被拒',
                  // @ts-expect-error deliberately a nonexistent value
                  () => kc.set('x', 'v', { accessible: 'always' }),
                  'TypeMismatchError');
    try {
      // @ts-expect-error same as above
      await kc.set('x', 'v', { accessible: 'always' });
    } catch (err) {
      const message = String(/** @type {any} */ (err).message);
      assert('错误信息列出了可选值', message.includes('whenUnlockedThisDeviceOnly'), true);
      assert('废弃的 always 不在可选值里', message.includes('"always"'), true);
    }
    assert('被拒之后那个键没被写进去', await kc.has('x'), false);

    // ---- Not blocking the main thread ----
    let timerRan = false;
    const writing = kc.set('slow', 'x'.repeat(2000));
    setTimeout(() => { timerRan = true; }, 0);
    await writing;
    // Like the same check in the file I/O step, it only holds one way: the timer running first
    // proves the heavy work is in the background; not running first proves nothing (the write's
    // resolution got into the main queue first, and the order isn't under our control; see
    // filesystem.js for why). So not running first reports unverified, not a failure
    if (timerRan) {
      assert('写入期间定时器照常跑（重活不在主线程）', timerRan, true);
    } else {
      console.log('  ! 钥匙串写入的兑现排在了 0 ms 定时器前面，顺序控制不了，这一条未验证');
    }
    await kc.remove('slow');

    await kc.clear();
    assert('收尾 clear 干净', (await kc.keys()).length, 0);

    // ---- Across processes: only this proves it really went into the keychain ----
    const runs = previousRuns === null ? 1 : Number(previousRuns) + 1;
    await kc.set('runs', String(runs));
    console.log('  ✓ Keychain 记到的启动次数 = ' + runs +
                (runs > 1 ? '（上一次存的还在，确实进了钥匙串）'
                          : '（再跑一次 run-sim.sh 应该看到 2）'));
    console.log('--- Keychain：以上异步断言跑完 ---');
  })();
}
