import { customEventWorks } from '../support.js';
// A16: WebSocket.
//
// Hits a public echo service, the same approach as the fetch section hitting httpbin: when the
// public service is unstable, report unverified, not failed.

/** @param {import("../main.js").StepContext} ctx */

export function stepWebSocket(ctx) {
  const { assert } = ctx;
  console.log('--- WebSocket ---');

  // ---- The parts that do not touch the network ----
  assert('CONNECTING', WebSocket.CONNECTING, 0);
  assert('OPEN', WebSocket.OPEN, 1);
  assert('CLOSING', WebSocket.CLOSING, 2);
  assert('CLOSED', WebSocket.CLOSED, 3);

  const idle = new WebSocket('wss://echo.websocket.org');
  assert('建完是 CONNECTING', idle.readyState, WebSocket.CONNECTING);
  assert('url 读得回来', idle.url, 'wss://echo.websocket.org');
  assert('还没握手完，没有子协议', idle.protocol, '');
  console.log('  实测：maximumMessageSize 默认 = ' + idle.maximumMessageSize);
  assert('maximumMessageSize 是正数', idle.maximumMessageSize > 0, true);
  idle.maximumMessageSize = 4096;
  assert('maximumMessageSize 写得进去', idle.maximumMessageSize, 4096);

  // Unknown event names are not rejected; they are treated as custom events (same as EventTarget
  // in browsers)
  assert('WebSocket：不认识的事件名当自定义事件', customEventWorks(idle, 'not-a-real-event'), '收到一次');

  // State changes only on the main thread: while the main thread is busy, readyState is not changed
  // from the background; calling close() after the handshake completes but before open is
  // dispatched means open never arrives afterward, and close arrives only once
  const busy = new WebSocket('wss://echo.websocket.org');
  /** @type {string[]} */
  const busyLog = [];
  for (const type of /** @type {const} */ (['open', 'error', 'close'])) busy.addEventListener(type, () => { busyLog.push(type); });
  const busyUntil = Date.now() + 2500;
  while (Date.now() < busyUntil && busy.readyState === WebSocket.CONNECTING) { /* block until the handshake completes in the background */ }
  assert('主线程忙着时 readyState 不被后台改掉', busy.readyState, WebSocket.CONNECTING);
  busy.close();
  assert('CONNECTING 时 close()：变成 CLOSING', busy.readyState, WebSocket.CLOSING);
  setTimeout(() => {
    assert('CONNECTING 时 close()：不再收到 open，close 只来一次',
           busyLog.filter((type) => type !== 'error').join(','), 'close');
    assert('CONNECTING 时 close()：最后是 CLOSED', busy.readyState, WebSocket.CLOSED);
  }, 3000);

  // Sending before it is open must be rejected. This does not touch the network: readyState is
  // still CONNECTING
  idle.send('too early').then(
    () => { console.log('  ✗ 没开就发居然成功了'); },
    (e) => {
      assert('没开就发被拒', e.name, 'InvalidStateError');
      assert('没开就发被拒：是 DOMException', e instanceof DOMException, true);
      // The connection may already have failed on its own (CLOSED). Per WHATWG, calling close() on
      // a CLOSED connection does nothing
      const before = idle.readyState;
      idle.close();
      assert('close 之后是 CLOSING', idle.readyState,
             before === WebSocket.CLOSED ? WebSocket.CLOSED : WebSocket.CLOSING);
    },
  );

  // ---- Actually make a connection ----
  const ws = new WebSocket('wss://echo.websocket.org', {
    headers: { 'X-Nacre-Probe': 'a16' },
  });
  /** @type {string[]} */
  const log = [];
  /** @type {any[]} */
  const messages = [];
  ws.addEventListener('open', () => log.push('open'));
  ws.addEventListener('error', (e) => {
    log.push('error');
    console.log('  ! WebSocket 出错（' + (e instanceof ErrorEvent ? 'ErrorEvent' : '不是 ErrorEvent') + '）：' +
                /** @type {ErrorEvent} */ (e).message);
  });
  /** @type {boolean[]} */
  const messageKinds = [];
  ws.addEventListener('message', (e) => {
    messageKinds.push(e instanceof MessageEvent);
    messages.push(/** @type {MessageEvent} */ (e).data);
  });
  /** @type {any} */
  let closeEvent = null;
  ws.addEventListener('close', (e) => { closeEvent = e; log.push('close'); });

  const token = 'nacre-' + Date.now();

  /**
   * Wait for a condition. If it does not happen in time, report unverified, **but still run
   * orElse**; otherwise the assertions queued after it would be dragged down by an unrelated
   * timeout (that is how the close group was once lost).
   * @param {string} what
   * @param {() => boolean} ready
   * @param {() => void} then
   * @param {() => void} [orElse]
   */
  function waitUntil(what, ready, then, orElse) {
    const deadline = Date.now() + 10000;
    const tick = () => {
      if (ready()) { then(); return; }
      if (Date.now() >= deadline) {
        console.log('  ! 10 秒内没等到「' + what + '」（公开 echo 服务可能不可用），' +
                    '这一条未验证');
        if (orElse) orElse();
        return;
      }
      setTimeout(tick, 150);
    };
    setTimeout(tick, 150);
  }

  waitUntil('连上', () => log.includes('open') || log.includes('error'), () => {
    if (!log.includes('open')) {
      console.log('  ! 没连上，后面这一组未验证');
      return;
    }
    assert('连上之后是 OPEN', ws.readyState, WebSocket.OPEN);

    ws.send(token).then(() => {
      waitUntil('文本回声', () => messages.some((m) => String(m).includes(token)), () => {
        assert('文本消息回来了', messages.some((m) => String(m).includes(token)), true);
        assert('message 事件是 MessageEvent', messageKinds.every((k) => k), true);
        assert('文本消息是字符串', typeof messages.find(
            (m) => String(m).includes(token)), 'string');

        // Binary: send a Blob, and what comes back should also be a Blob.
        //
        // **Sending it is our job; whether it comes back is the server's**: a public echo service
        // does not necessarily support binary frames, so if the echo does not arrive, report
        // unverified and carry on. Send a TypedArray directly, no need to wrap it in a Blob
        // yourself: the JS side wraps it for you
        const bytes = new Uint8Array([1, 2, 3, 4, 5]);
        ws.send(bytes).then(
          () => { assert('二进制发得出去', true, true); afterBinarySent(); },
          (e) => { console.log('  ! 二进制发不出去：' + e.message); afterBinarySent(); },
        );

        function afterBinarySent() {
          waitUntil('二进制回声', () => messages.some((m) => m instanceof Blob), () => {
            const blob = /** @type {Blob} */ (messages.find((m) => m instanceof Blob));
            assert('二进制消息回来了是 Blob', blob instanceof Blob, true);
            assert('二进制消息的长度对', blob.size, 5);
            afterBinary();
          }, () => {
            console.log('  实测：这一刻收到的消息 = [' +
                        messages.map((m) => (m instanceof Blob ? 'Blob(' + m.size + ')'
                                                               : typeof m)) + ']');
            afterBinary();
          });
        }

        function afterBinary() {
          // ping: protocol level, needs no cooperation from the server application
          ws.ping().then(
            (ok) => { assert('ping 拿到 pong', ok, true); finish(); },
            (e) => {
              console.log('  ! ping 失败（服务端可能不回 pong）：' + e.message);
              finish();
            },
          );
        }
      });
    });
  });

  function finish() {
    // If the connection is already gone there is no "clean close" to speak of: close was sent
    // long before
    if (log.includes('error')) {
      console.log('  ! 连接中途断了（服务端掐的），干净关闭这一组未验证');
      assert('断开也会发 close 事件', log.includes('close'), true);
      assert('断开后是 CLOSED', ws.readyState, WebSocket.CLOSED);
      // 1006 is RFC 6455's "abnormal closure", which can only be generated by the endpoint itself
      assert('异常断开的关闭码是 1006', closeEvent.code, 1006);
      assert('异常断开不是干净关闭', closeEvent.wasClean, false);
      console.log('--- WebSocket：以上异步断言跑完 ---');
      return;
    }
    ws.close(1000, 'bye');
    assert('close 之后是 CLOSING', ws.readyState, WebSocket.CLOSING);
    waitUntil('关闭事件', () => closeEvent !== null, () => {
      assert('收到 close 事件', log.includes('close'), true);
      assert('关完是 CLOSED', ws.readyState, WebSocket.CLOSED);
      assert('关闭码是我们给的', closeEvent.code, 1000);
      assert('close 事件是 CloseEvent', closeEvent instanceof CloseEvent, true);
      assert('是干净关闭', closeEvent.wasClean, true);
      console.log('--- WebSocket：以上异步断言跑完 ---');
    });
  }
}
