// Remote notifications: application.remoteNotifications (@nacrejs/push).
//
// Really registering needs a signing provisioning profile with the push capability: the wildcard
// profile normally used for the acceptance tests has no aps-environment, and the system rejects
// register(); when signed with the push capability the system gives a real token.
// So this step has two parts:
//   1. Really call register(); the result is only printed, and a few more checks run depending on
//      the result (when a token was obtained)
//   2. The example module calls the App delegate's three callbacks the way the system does (got a
//      token, registration failed, silent notification received), checking all of the JS side's
//      behavior. Must pass under both signings

/** @param {() => void} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : String(err);
  }
}

/** Lets events dispatched on the next turn arrive first */
const tick = () => new Promise((resolve) => setTimeout(resolve, 30));

/** @param {import("../main.js").StepContext} ctx */
export async function stepPush(ctx) {
  const { assert } = ctx;
  console.log('--- 远程推送 ---');
  const example = application.nativeModules.get('example');
  if (example === null) {
    assert('远程推送：示例模块在', false, true);
    return;
  }
  const rn = application.remoteNotifications;

  // ---- The object ----
  assert('远程推送：每次读是同一个对象', application.remoteNotifications === rn, true);
  assert('远程推送：直接继承 EventTarget',
         Object.getPrototypeOf(RemoteNotifications.prototype), EventTarget.prototype);
  assert('远程推送：不能 new', thrown(() => new /** @type {any} */ (RemoteNotifications)()), 'TypeError');
  assert('远程推送：isRegistered 是布尔', typeof rn.isRegistered, 'boolean');

  /** @param {Promise<string>} p */
  const settle = (p) => p.then((value) => ({ ok: true, value, kind: '' }),
                                (err) => ({ ok: false, value: err instanceof Error ? err.message : String(err),
                                            kind: (err instanceof DOMException ? 'DOMException ' : '') +
                                                  (err instanceof Error ? err.name : '') }));

  // ---- Really registering: the result depends on whether the signing profile has the push
  // entitlement; only printed ----
  // Every register() call gets an answer from the system a little later (a real token or a
  // failure). Wherever a test double answered first below, wait for the real answer to arrive
  // before going on, so it doesn't overwrite the value the double gave
  const real = await Promise.race([
    settle(rn.register()),
    new Promise((resolve) => setTimeout(() => resolve(null), 10000)),
  ]);
  const realResult = /** @type {{ ok: boolean, value: string, kind: string } | null} */ (real);
  console.log('  · 实测：真的调 register() —— ' + (realResult === null ? '10 秒内没有结果'
    : realResult.ok ? '兑现，令牌 ' + realResult.value.length / 2 + ' 字节' : '拒绝：' + realResult.value));
  if (realResult !== null && !realResult.ok) {
    assert('远程推送：系统拒绝注册时是 DOMException OperationError', realResult.kind, 'DOMException OperationError');
  }
  if (realResult !== null && realResult.ok) {
    assert('远程推送：真的拿到的令牌是小写十六进制', /^[0-9a-f]+$/.test(realResult.value), true);
    assert('远程推送：真的拿到令牌之后 token 就是它', rn.token, realResult.value);
    assert('远程推送：真的注册之后 isRegistered 是 true', rn.isRegistered, true);
  }

  // ---- Several register() calls waiting at once get the same result (that one real answer) ----
  if (realResult !== null) {
    const [x, y] = await Promise.all([settle(rn.register()), settle(rn.register())]);
    assert('远程推送：同时等着的两个 register() 拿到同一个结果',
           x.ok === y.ok && x.value === y.value, true);
  }

  // After the test double answers first, the system's real answer to that registration is still on
  // its way. With the push entitlement it's a real token: token is first the double's value, and
  // changes when the real token arrives; waiting for tokenchange tells when it has arrived. Without
  // the push entitlement it's a failure; by then nobody is waiting, nothing changes, and there's no
  // need to wait
  const hasEntitlement = realResult !== null && realResult.ok;
  /** Waits for the next tokenchange, at most 10 seconds. true if it came */
  const nextTokenChange = () => new Promise((resolve) => {
    const timer = setTimeout(() => { rn.removeEventListener('tokenchange', on); resolve(false); }, 10000);
    const on = () => { clearTimeout(timer); rn.removeEventListener('tokenchange', on); resolve(true); };
    rn.addEventListener('tokenchange', on);
  });

  // ---- A waiting register() resolves to the token the system gives (the test double answers
  // first) ----
  let arrived = hasEntitlement ? nextTokenChange() : null;
  const pending = rn.register();
  assert('远程推送：测试替身调了委托', example.call('simulatePushToken', '0a0b0c0d'), true);
  // Read in the same turn: with the push entitlement, the system's real token may arrive on the
  // next turn
  assert('远程推送：token 是最近一次拿到的令牌', rn.token, '0a0b0c0d');
  assert('远程推送：register() 兑现成十六进制的令牌', await pending, '0a0b0c0d');
  if (hasEntitlement && realResult !== null) {
    // The tokenchange above was triggered by the double's token; wait once more, for the real token
    // to come back
    await arrived;
    arrived = nextTokenChange();
    assert('远程推送：系统真的回应到了，token 回到真令牌', await arrived && rn.token === realResult.value, true);
  }

  // ---- Registration failure ----
  example.call('simulatePushToken', 'ffff0000');
  await tick();
  arrived = hasEntitlement ? nextTokenChange() : null;
  const failing = rn.register();
  assert('远程推送：测试替身调了失败的委托', example.call('simulatePushFailure', 'no valid aps-environment entitlement'), true);
  assert('远程推送：注册失败不改 token', rn.token, 'ffff0000');
  const failed = await settle(failing);
  assert('远程推送：注册失败，register() 拒绝', failed.ok, false);
  assert('远程推送：拒绝带着系统给的原因', failed.value.includes('aps-environment'), true);
  if (arrived !== null) await arrived;

  // ---- tokenchange is dispatched when the token changes (test double only, no more register()
  // calls) ----
  let changes = 0;
  rn.addEventListener('tokenchange', () => { changes++; });
  example.call('simulatePushToken', '00ff10ab');
  await tick();
  assert('远程推送：令牌变了，token 跟着变', rn.token, '00ff10ab');
  assert('远程推送：令牌变了，派发 tokenchange', changes, 1);
  example.call('simulatePushToken', '00ff10ab');
  await tick();
  assert('远程推送：令牌没变，不派发 tokenchange', changes, 1);
  example.call('simulatePushToken', 'abcdef01');
  await tick();
  assert('远程推送：又变了，再派发一次', changes + ' ' + rn.token, '2 abcdef01');

  // ---- Unregistering ----
  assert('远程推送：unregister() 不抛', thrown(() => rn.unregister()), '没抛');
  assert('远程推送：unregister() 之后 isRegistered 是 false', rn.isRegistered, false);

  // ---- Silent notifications ----
  assert('远程推送：没有 push 监听器，告诉系统没有新数据',
         await example.callAsync('simulateSilentPush', { aps: { 'content-available': 1 } }), 'noData');

  /** @type {PushEvent | null} */
  let got = null;
  let mode = 'resolve';
  /** @param {PushEvent} e */
  const onPush = (e) => {
    got = e;
    if (mode === 'resolve') e.waitUntil(new Promise((resolve) => setTimeout(resolve, 50)));
    if (mode === 'reject') e.waitUntil(Promise.reject(new Error('拉数据失败')));
    if (mode === 'value') e.waitUntil(/** @type {any} */ (7));
  };
  rn.addEventListener('push', onPush);
  assert('远程推送：waitUntil 的 Promise 兑现，告诉系统有新数据',
         await example.callAsync('simulateSilentPush', { aps: { 'content-available': 1 }, orderId: 42 }), 'newData');
  const event = /** @type {PushEvent | null} */ (got);
  assert('远程推送：push 事件带着推送的内容', event !== null && event.data.orderId, 42);
  assert('远程推送：push 事件带着 aps', event !== null && JSON.stringify(event.data.aps), '{"content-available":1}');
  assert('远程推送：push 事件不可取消', event !== null && event.cancelable, false);
  assert('远程推送：派发完之后再调 waitUntil 抛 InvalidStateError',
         thrown(() => { if (event !== null) event.waitUntil(Promise.resolve()); }), 'InvalidStateError');
  {
    let late = null;
    try { if (event !== null) event.waitUntil(Promise.resolve()); } catch (err) { late = err; }
    assert('远程推送：waitUntil 抛的是 DOMException', late instanceof DOMException, true);
  }
  mode = 'reject';
  assert('远程推送：waitUntil 的 Promise 拒绝，告诉系统失败了',
         await example.callAsync('simulateSilentPush', { aps: { 'content-available': 1 } }), 'failed');
  mode = 'none';
  assert('远程推送：监听器没调 waitUntil，告诉系统没有新数据',
         await example.callAsync('simulateSilentPush', { aps: { 'content-available': 1 } }), 'noData');
  mode = 'value';
  assert('远程推送：waitUntil 给的不是 Promise，当成已经兑现',
         await example.callAsync('simulateSilentPush', { aps: { 'content-available': 1 } }), 'newData');
  rn.removeEventListener('push', onPush);
}
