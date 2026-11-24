// Copied from acceptance/src/steps/websocket.js with one change: ping. OkHttp has no public API to
// "send a ping by hand and wait for the pong" (it only sends them automatically on a timer), so on
// Android ping() rejects with NotSupportedError, and this asserts that (the iOS copy expects "got
// the pong", and records unverified when it does not get one).
import { customEventWorks } from '../support.js';
// A16: WebSocket.
//
// Talks to a public echo service, the same approach as the fetch part talking to httpbin: when the
// public service is unstable it reports unverified, not a failure.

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

  // Unknown event names are not rejected; they are treated as custom events (as with EventTarget in
  // browsers)
  assert('WebSocket：不认识的事件名当自定义事件', customEventWorks(idle, 'not-a-real-event'), '收到一次');

  // Sending before open must be rejected. This one does not touch the network: readyState is still
  // CONNECTING
  idle.send('too early').then(
    () => { console.log('  ✗ 没开就发居然成功了'); },
    (e) => {
      assert('没开就发被拒', e.name, 'InvalidStateError');
      assert('没开就发被拒：是 DOMException', e instanceof DOMException, true);
      // The connection may already have failed on its own (CLOSED). Per WHATWG, close() on a CLOSED
      // connection does nothing
      const before = idle.readyState;
      idle.close();
      assert('close 之后是 CLOSING', idle.readyState,
             before === WebSocket.CLOSED ? WebSocket.CLOSED : WebSocket.CLOSING);
    },
  );

  // ---- Really open a connection ----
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
   * Waits for a condition. If it is not met in time, reports unverified, **but orElse still runs**;
   * otherwise the assertions after it would be dragged down by an unrelated timeout.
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

        // Binary: send a Blob, and what comes back should be a Blob too.
        //
        // **Getting it out is our job, whether it comes back is the server's**: the public echo
        // service does not necessarily support binary frames, so if this echo does not arrive it
        // reports unverified and carries on.
        // Send the TypedArray directly, without wrapping it in a Blob yourself: the JS side wraps
        // it for you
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
          // Android: OkHttp has no public manual ping, explicitly unsupported
          ws.ping().then(
            () => { assert('ping 在 Android 上以 NotSupportedError 被拒', '兑现了', 'NotSupportedError'); finish(); },
            (e) => { assert('ping 在 Android 上以 NotSupportedError 被拒', e.name, 'NotSupportedError'); finish(); },
          );
        }
      });
    });
  });

  function finish() {
    // Once the connection has dropped there is no "clean close" to speak of: close was sent long
    // ago
    if (log.includes('error')) {
      console.log('  ! 连接中途断了（服务端掐的），干净关闭这一组未验证');
      assert('断开也会发 close 事件', log.includes('close'), true);
      assert('断开后是 CLOSED', ws.readyState, WebSocket.CLOSED);
      // 1006 is the "abnormal closure" defined by RFC 6455, which only an endpoint itself can
      // generate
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
