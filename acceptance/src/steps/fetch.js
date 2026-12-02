// fetch, Blob, AbortController.

/** @param {import("../main.js").StepContext} ctx */
export function stepFetch(ctx) {
  const { assert } = ctx;
  // ===== fetch =====
  // Runs against the public httpbin.org; no local server needed. The cost is that these assertions
  // depend on the internet: with no network, or with httpbin down, it all fails, which is expected
  // and not a runtime problem.
  // The timings also include real RTT now (measured about 1.5 s per request); don't use them to
  // gauge the bridge's overhead.
  (async () => {
    const base = 'https://httpbin.org';
    console.log('  --- fetch ---');
    try {
      // /response-headers echoes the query parameters back as response headers, really sending two
      // for the same name, which is just right for checking that "multiple values of one name are
      // joined with ', '"
      const res = await fetch(base + '/response-headers?x-multi=one&x-multi=two');
      assert('status', res.status, 200);
      assert('ok', res.ok, true);
      assert('url 是绝对的', res.url,
             base + '/response-headers?x-multi=one&x-multi=two');
      assert('响应首部大小写不敏感', res.headers.get('CONTENT-TYPE'), 'application/json');
      assert('同名多值合并', res.headers.get('x-multi'), 'one, two');
      const data = await res.json();
      assert('json() 解析出数组', Array.isArray(data['x-multi']), true);
      assert('body 读过之后 bodyUsed', res.bodyUsed, true);
      try { await res.json(); console.log('  ✗ body 居然能读第二次'); }
      catch (err) { assert('body 不能读第二次', err.constructor.name, 'TypeError'); }

      // text(): UTF-8 decoding in the background
      const t = await (await fetch(base + '/range/16')).text();
      assert('text()', t, 'abcdefghijklmnop');

      // 404 isn't a network error: fetch still resolves, only ok is false
      const r404 = await fetch(base + '/status/404');
      assert('404 不拒绝，只是 ok=false', r404.ok, false);
      assert('404 的 status', r404.status, 404);

      // arrayBuffer takes the zero-copy path. /range/N is a deterministic a-z cycle, not random
      // bytes
      const buf = await (await fetch(base + '/range/256')).arrayBuffer();
      assert('arrayBuffer 是 ArrayBuffer', buf instanceof ArrayBuffer, true);
      assert('arrayBuffer 长度', buf.byteLength, 256);
      const view = new Uint8Array(buf);
      assert('arrayBuffer 内容对得上', view[0] + ',' + view[255], '97,118');  // 'a','v'

      // POST with a body and a custom header; /post echoes back what it received
      const post = await fetch(base + '/post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 来自: 'nacre' }),
      });
      const echo = await post.json();
      assert('POST 的 method 到了服务器', echo.method, 'POST');
      assert('POST 的 body 到了服务器（含中文）', echo.json.来自, 'nacre');
      assert('自定义首部到了服务器', echo.headers['Content-Type'], 'application/json');

      // Only network-layer failures reject
      try {
        await fetch('http://127.0.0.1:1/nope');
        console.log('  ✗ 连不上居然没拒绝');
      } catch (err) {
        assert('连不上时拒绝', err.constructor.name, 'TypeError');
      }
      try { await fetch('/相对路径'); console.log('  ✗ 相对 URL 居然通过'); }
      catch (err) { assert('相对 URL 被拒（没有 base）', err.constructor.name, 'TypeError'); }

      // --- Blob: the bytes don't enter the V8 heap ---
      const blob = await (await fetch(base + '/range/256')).blob();
      assert('blob() 返回 Blob', blob instanceof Blob, true);
      assert('blob.size', blob.size, 256);
      // Per the Web, blob()'s type is the response's Content-Type: parsed, normalized (spaces and
      // quotes removed), then lowercased like a Blob's type; an empty string if it can't be parsed
      assert('blob() 的 type 是响应的 Content-Type', blob.type, 'application/octet-stream');
      const typed = await (await fetch(base + '/response-headers?Content-Type=' +
                                       encodeURIComponent('Text/Plain; Charset="UTF-8"'))).blob();
      assert('blob() 的 type：规范化、转小写', typed.type, 'text/plain;charset=utf-8');
      // An unparseable Content-Type is tested with a self-built Response: httpbin replaces nonsense
      // with text/plain; charset=utf-8
      const untyped = await new Response('x', { headers: { 'Content-Type': 'nonsense' } }).blob();
      assert('blob() 的 type：Content-Type 认不出来是空串', untyped.type, '');
      const blobBuf = await blob.arrayBuffer();
      assert('Blob 能取出字节', new Uint8Array(blobBuf)[255], 118);
      const textBlob = new Blob(['前缀-', '后缀'], { type: 'text/plain' });
      assert('new Blob 拼字符串', await textBlob.text(), '前缀-后缀');
      // Invalid UTF-8 is replaced with U+FFFD per the Web; the rest decodes as usual
      assert('Blob 的 text()：非法字节换成 U+FFFD',
             await new Blob([new Uint8Array([0x61, 0xff, 0x62])]).text(), 'a\uFFFDb');
      assert('Blob 的 text()：末尾截断的多字节字符换成一个 U+FFFD',
             await new Blob([new Uint8Array([0x61, 0xe4, 0xb8])]).text(), 'a\uFFFD');
      // /base64/ decodes the base64 in the path and echoes it back: Yf9i is 61 FF 62
      assert('响应的 text()：非法字节换成 U+FFFD', await (await fetch(base + '/base64/Yf9i')).text(), 'a\uFFFDb');
      assert('new Blob 的 type', textBlob.type, 'text/plain');
      assert('new Blob 的 size（UTF-8 字节数）', textBlob.size, 13);  // 6+1+6
      const bytesBlob = new Blob([new Uint8Array([1, 2, 3])]);
      assert('new Blob 吃 TypedArray', bytesBlob.size, 3);

      // --- AbortController ---
      const ctrl = new AbortController();
      assert('signal 初始未中止', ctrl.signal.aborted, false);
      let gotAbortEvent = false;
      ctrl.signal.addEventListener('abort', () => { gotAbortEvent = true; });
      // /delay/5 takes 5 seconds to respond, plenty of time to cancel it before it comes back
      const slowRequest = fetch(base + '/delay/5', { signal: ctrl.signal });
      setTimeout(() => ctrl.abort(), 200);
      try {
        await slowRequest;
        console.log('  ✗ 取消了居然还成功');
      } catch (err) {
        assert('取消后拒绝，name 是 AbortError', err.name, 'AbortError');
        assert('取消后拒绝的是 DOMException，code 20', err instanceof DOMException && err.code, 20);
      }
      assert('abort 事件派发了', gotAbortEvent, true);
      assert('中止后 aborted', ctrl.signal.aborted, true);
      // reason's type is unknown: any value can be an abort reason; those are the Web's semantics
      assert('reason 默认是 AbortError',
           /** @type {Error} */ (ctrl.signal.reason).name, 'AbortError');
      assert('reason 默认是 DOMException', ctrl.signal.reason instanceof DOMException, true);
      ctrl.abort();   // aborting again is a no-op and must not dispatch again
      assert('重复 abort 不出错', ctrl.signal.aborted, true);

      // With an already-aborted signal, the request should never be sent
      try {
        await fetch(base + '/get', { signal: AbortSignal.abort() });
        console.log('  ✗ 已中止的 signal 居然还发请求');
      } catch (err) {
        assert('已中止的 signal 直接拒绝', err.name, 'AbortError');
      }
      // Timeout: only possible now that there are timers
      try {
        await fetch(base + '/delay/5', { signal: AbortSignal.timeout(300) });
        console.log('  ✗ 超时了居然还成功');
      } catch (err) {
        assert('AbortSignal.timeout 到点中止', err.name, 'AbortError');
      }
      {
        const timed = AbortSignal.timeout(10);
        await new Promise((resolve) => setTimeout(resolve, 100));
        const reason = timed.reason;
        assert('AbortSignal.timeout 的 reason 是 DOMException TimeoutError，code 23',
               reason instanceof DOMException ? reason.name + ' ' + reason.code : String(reason),
               'TimeoutError 23');
      }
      try { AbortSignal.abort().throwIfAborted(); console.log('  ✗ throwIfAborted 没抛'); }
      catch (err) { assert('throwIfAborted 抛的是 reason', err.name, 'AbortError'); }

      // Concurrency: check that requests go out in parallel, not one after another.
      //
      // What's asserted is **elapsed time**, not success rate: httpbin answers bursts of concurrent
      // requests with 429 (measured: 6 of 10 sent together were rate-limited); that's the public
      // service's quota, not a runtime problem.
      // And a 429 is itself a normal server reply, which still proves the request went out.
      const single0 = Date.now();
      await fetch(base + '/range/8?warm=1');
      const singleMs = Date.now() - single0;

      const t0 = Date.now();
      const batch = await Promise.allSettled(
        Array.from({ length: 10 }, (_, i) =>
          fetch(base + '/range/8?i=' + i).then((r) => r.status)));
      const batchMs = Date.now() - t0;
      const ok200 = batch.filter(
        (r) => r.status === 'fulfilled' && r.value === 200).length;
      assert('10 个请求全都有结果', batch.length, 10);
      assert('没有串行（10 个的耗时 < 单次的 4 倍）', batchMs < singleMs * 4, true);
      console.log('  ✓ 单次', singleMs, 'ms，10 个并发', batchMs,
                  'ms，其中 200 的有', ok200, '个（其余被 httpbin 限流）');
    } catch (err) {
      console.log('  ✗ fetch 用例整体出错:', err && err.message);
    }
  })();

  // ===== Response collected while its body is being read (regression) =====
  //
  // `fetch(url).then((res) => res.text())`: once text() returns, nobody holds res.
  // Before the fix, if res was collected before the body finished downloading → native's record of
  // the request was deleted with it → the download-complete callback couldn't find the record by id
  // → this Promise never settled.
  //
  // The control group is another equally slow response that is neither read nor referenced once it
  // arrives. Only if it is collected **before** the download ends has GC really hit that time
  // window, and only then do this run's results count.
  (async () => {
    const { storage } = application;
    const tickKey = 'nacre.acceptance.gcTick';
    const noop = () => {};
    try {
      // /drip: the response headers come back immediately, the body trickles in over 6 seconds
      const drip = 'https://httpbin.org/drip?duration=6&numbytes=60&code=200&delay=0';
      const t0 = performance.now();
      let state = 'pending';
      let length = -1;
      let collectedAt = -1;
      let pendingWhenCollected = false;
      // The control group uses FinalizationRegistry, not WeakRef: polling deref() keeps the target
      // alive until the end of the current task, and incremental marking spans several tasks, so
      // it's effectively kept alive forever. Measured: written that way, the control group is never
      // collected.
      const registry = new FinalizationRegistry(() => {
        collectedAt = Math.round(performance.now() - t0);
        pendingWhenCollected = state === 'pending';
      });

      fetch(drip + '&who=read')
        .then((res) => {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.text();
        })
        .then((text) => { state = 'fulfilled'; length = text.length; },
              (err) => { state = 'rejected: ' + (err && err.message); });
      const controlOK = await fetch(drip + '&who=control').then((res) => {
        registry.register(res, 0);
        return res.ok;
      });

      // Cleanup callbacks are tasks in V8's platform queue and only run in a turn where a native
      // event comes in.
      // Timer turns don't count, so every tick writes local storage once and the change event
      // brings it along.
      storage.addEventListener('change', noop);
      for (let tick = 0; state === 'pending' && performance.now() - t0 < 15000; tick++) {
        if (collectedAt < 0) {
          // Cleanup callbacks need a **full** GC; small objects only trigger young-generation
          // collection.
          // Large buffers count as off-heap memory; at 96 MB per tick, a full collection happens
          // about every 3 seconds (measured).
          for (let i = 0; i < 24; i++) new Uint8Array(4 << 20);
          for (let i = 0; i < 20; i++) {
            /** @type {object[]} */ const junk = [];
            for (let j = 0; j < 3000; j++) junk.push({ i, j, s: 'x'.repeat(16) + j });
          }
        }
        storage.set(tickKey, tick);
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      const waited = Math.round(performance.now() - t0);

      console.log('--- fetch：读 body 期间 Response 被回收 ---');
      if (!controlOK || state.startsWith('rejected')) {
        console.log('  ! 慢响应没拿到（' + state + '），多半是 httpbin 限流，这一条未验证');
      } else if (collectedAt < 0 || !pendingWhenCollected) {
        console.log('  ! 对照组没在下载结束之前被回收（collectedAt = ' + collectedAt +
                    '），GC 没赶上，这一条未验证');
      } else if (state === 'pending') {
        console.log('  ✗ 读取开始之后丢掉 Response：对照组在 ' + collectedAt +
                    ' ms 被回收，读取的 Promise 等了 ' + waited + ' ms 还没结算');
      } else {
        console.log('  ✓ 读取开始之后丢掉 Response：对照组在 ' + collectedAt +
                    ' ms 被回收，读取在 ' + waited + ' ms 照常结算');
        assert('读到的内容完整（60 字节）', length, 60);
      }
    } catch (err) {
      console.log('  ✗ 「读 body 期间被回收」用例整体出错:', err && /** @type {Error} */ (err).message);
    } finally {
      storage.removeEventListener('change', noop);
      storage.remove(tickKey);
      console.log('--- fetch：以上回归跑完 ---');
    }
  })();

  // ===== Local body: self-constructed Request / Response (regression) =====
  //
  // `new Request(url, { body: 'hello' }).text()` and `new Response('hello').text()` used to both be
  // rejected: reading only recognized a network request's id, which self-constructed ones don't
  // have, and Response's constructor didn't store body at all. Now body is always stored as a Blob,
  // and both reading and sending go through it.
  (async () => {
    /**
     * The result of the read, or the rejection reason. Keeps one failure from interrupting the
     * assertions after it
     * @param {() => Promise<unknown>} read
     */
    const outcome = async (read) => {
      try { return await read(); }
      catch (err) { return 'rejected: ' + /** @type {Error} */ (err).name; }
    };
    /** @param {ArrayBuffer} buffer */
    const bytesOf = (buffer) => Array.from(new Uint8Array(buffer)).join(',');
    const url = 'https://example.com/';

    try {
      console.log('--- fetch：本地 body ---');

      // --- Request ---
      const req = new Request(url, { method: 'POST', body: 'hello' });
      assert('Request：读之前 bodyUsed', req.bodyUsed, false);
      assert('Request：text()', await outcome(() => req.text()), 'hello');
      assert('Request：读之后 bodyUsed', req.bodyUsed, true);
      assert('Request：第二次读被拒', await outcome(() => req.text()), 'rejected: TypeError');
      assert('Request：json()',
             JSON.stringify(await outcome(() => new Request(url, { method: 'POST', body: '{"a":1}' }).json())),
             '{"a":1}');
      assert('Request：arrayBuffer() 是 UTF-8 字节',
             await outcome(async () => bytesOf(await new Request(url, { method: 'POST', body: '你好' }).arrayBuffer())),
             '228,189,160,229,165,189');
      assert('Request：blob() 的大小',
             await outcome(async () => (await new Request(url, { method: 'POST', body: 'hello' }).blob()).size), 5);

      // --- Response ---
      assert('Response：text()', await outcome(() => new Response('hello').text()), 'hello');
      assert('Response：json()',
             JSON.stringify(await outcome(() => new Response('{"ok":true}').json())), '{"ok":true}');
      assert('Response：arrayBuffer()',
             await outcome(async () => bytesOf(await new Response('AB').arrayBuffer())), '65,66');
      assert('Response：blob() 的大小',
             await outcome(async () => (await new Response('hello').blob()).size), 5);
      assert('Response：blob() 的 type 是 Content-Type（字符串默认 text/plain，转小写）',
             await outcome(async () => (await new Response('hello').blob()).type), 'text/plain;charset=utf-8');
      assert('Response：自己写的 Content-Type 照它，不照 body 的',
             await outcome(async () => (await new Response(new Blob(['x'], { type: 'image/png' }),
               { headers: { 'Content-Type': 'Application/JSON' } }).blob()).type), 'application/json');
      assert('Request：blob() 的 type 是 Content-Type',
             await outcome(async () => (await new Request('https://example.com/', { method: 'POST', body: 'hi' }).blob()).type),
             'text/plain;charset=utf-8');
      const res = new Response('once');
      await outcome(() => res.text());
      assert('Response：读之后 bodyUsed', res.bodyUsed, true);
      assert('Response：第二次读被拒', await outcome(() => res.arrayBuffer()), 'rejected: TypeError');

      // --- Binary body ---
      const raw = new Uint8Array([0, 255, 16, 128]);
      assert('Response：body 是类型数组',
             await outcome(async () => bytesOf(await new Response(raw).arrayBuffer())), '0,255,16,128');
      assert('Response：body 是 ArrayBuffer',
             await outcome(async () => bytesOf(await new Response(raw.buffer).arrayBuffer())), '0,255,16,128');
      assert('Response：body 是 Blob',
             await outcome(async () => bytesOf(await new Response(new Blob([raw])).arrayBuffer())), '0,255,16,128');
      assert('Request：body 是类型数组',
             await outcome(async () => bytesOf(await new Request(url, { method: 'POST', body: raw }).arrayBuffer())),
             '0,255,16,128');
      assert('Request：body 是 Blob，blob() 读回同样的字节',
             await outcome(async () => {
               const sent = new Request(url, { method: 'POST', body: new Blob([raw]) });
               return bytesOf(await (await sent.blob()).arrayBuffer());
             }), '0,255,16,128');

      // --- String parts of a Blob are encoded as UTF-8 as is, keeping a leading U+FEFF ---
      // CSV exported for Excel is often written as new Blob(['﻿' + csv]); without these three bytes
      // Chinese text comes out garbled.
      // Only bytes are compared: text() decodes UTF-8 per the Web and strips a leading BOM
      assert('Blob：字符串开头的 U+FEFF 留着',
             await outcome(async () => bytesOf(await new Blob(['﻿abc']).arrayBuffer())), '239,187,191,97,98,99');
      assert('Blob：开头的 U+FEFF 算 3 个字节', new Blob(['﻿abc']).size, 6);
      assert('Blob：单独一段 U+FEFF 也留着',
             await outcome(async () => bytesOf(await new Blob(['﻿', 'abc']).arrayBuffer())), '239,187,191,97,98,99');
      assert('Blob：落单的代理项编码成 U+FFFD',
             await outcome(async () => bytesOf(await new Blob(['a\uD800b']).arrayBuffer())), '97,239,191,189,98');
      assert('Blob：别的值照 String() 转',
             await outcome(() => new Blob(/** @type {any} */ ([1, true, null, undefined, {}])).text()),
             '1truenullundefined[object Object]');
      assert('Blob：Symbol 转不成字符串，抛 TypeError',
             await outcome(async () => new Blob(/** @type {any} */ ([Symbol('x')]))), 'rejected: TypeError');
      assert('Request：字符串 body 开头的 U+FEFF 留着',
             await outcome(async () => bytesOf(await new Request(url, { method: 'POST', body: '﻿abc' }).arrayBuffer())),
             '239,187,191,97,98,99');
      assert('Response：字符串 body 开头的 U+FEFF 留着',
             await outcome(async () => bytesOf(await new Response('﻿abc').arrayBuffer())), '239,187,191,97,98,99');

      // --- Empty string: there is a body, just of length 0 ---
      const emptyText = new Response('');
      assert('空串：text()', await outcome(() => emptyText.text()), '');
      assert('空串：也算读过', emptyText.bodyUsed, true);

      // --- No body: empty content per the Web, not counted as read, can be read repeatedly ---
      const none = new Response();
      assert('没有 body：text()', await outcome(() => none.text()), '');
      assert('没有 body：bodyUsed 保持 false', none.bodyUsed, false);
      assert('没有 body：可以再读一次', await outcome(() => none.text()), '');
      assert('没有 body：arrayBuffer() 是 0 字节',
             await outcome(async () => (await new Response(null).arrayBuffer()).byteLength), 0);
      assert('没有 body：blob() 是空的',
             await outcome(async () => (await new Response().blob()).size), 0);
      assert('没有 body：json() 因为解析空串被拒',
             await outcome(() => new Response().json()), 'rejected: SyntaxError');
      assert('没有 body：GET 请求的 text()', await outcome(() => new Request(url).text()), '');

      // --- Other types are converted with String() ---
      assert('数当 body：按 String() 转',
             await outcome(() => new Response(/** @type {any} */ (42)).text()), '42');
      assert('URLSearchParams 当 body：得到序列化之后的串',
             await outcome(() => new Response(new URLSearchParams({ a: '1', b: '2' })).text()), 'a=1&b=2');

      // --- The default Content-Type, per the Web ---
      assert('字符串 body 的默认 Content-Type',
             new Response('x').headers.get('content-type'), 'text/plain;charset=UTF-8');
      assert('自己给了 Content-Type 就不覆盖',
             new Response('{}', { headers: { 'Content-Type': 'application/json' } }).headers.get('content-type'),
             'application/json');
      assert('Blob body 用 Blob 的 type',
             new Response(new Blob(['x'], { type: 'image/png' })).headers.get('content-type'), 'image/png');
      assert('没有 type 的 Blob 不加 Content-Type',
             new Response(new Blob(['x'])).headers.get('content-type'), null);
      assert('ArrayBuffer body 不加 Content-Type',
             new Response(raw.buffer).headers.get('content-type'), null);
      assert('URLSearchParams body 的默认 Content-Type',
             new Response(new URLSearchParams({ a: '1' })).headers.get('content-type'),
             'application/x-www-form-urlencoded;charset=UTF-8');
      assert('没有 body 不加 Content-Type', new Response().headers.get('content-type'), null);
      assert('Request 同样加默认的 Content-Type',
             new Request(url, { method: 'POST', body: 'x' }).headers.get('content-type'),
             'text/plain;charset=UTF-8');

      // --- clone ---
      const original = new Request(url, { method: 'POST', body: 'twice' });
      const copy = original.clone();
      assert('clone：原件读得出', await outcome(() => original.text()), 'twice');
      assert('clone：副本不受原件影响', copy.bodyUsed, false);
      assert('clone：副本也读得出', await outcome(() => copy.text()), 'twice');
      assert('clone：读过之后再 clone 抛（和 Web 一致）',
             (() => { try { original.clone(); return '没抛'; }
                      catch (err) { return /** @type {Error} */ (err).name; } })(), 'TypeError');

      // --- signal: the cancellation signal is carried on the Request ---
      //
      // This only checks "where it's stored and how it's passed", without sending requests; real
      // cancellation is checked against the local test server in the "reading while downloading"
      // step.
      {
        /** @param {() => unknown} fn */
        const thrownName = (fn) => {
          try { fn(); return '没抛'; }
          catch (err) { return /** @type {Error} */ (err).name; }
        };
        const owner = new AbortController();
        const other = new AbortController();
        const carrying = new Request(url, { signal: owner.signal });
        assert('Request 的 signal：带了哪个就是哪个', carrying.signal === owner.signal, true);
        const plain = new Request(url);
        assert('Request 的 signal：没带也有一个 AbortSignal', plain.signal instanceof AbortSignal, true);
        assert('Request 的 signal：没带的那个没有中止', plain.signal.aborted, false);
        assert('Request 的 signal：每次读是同一个对象', plain.signal === plain.signal, true);
        assert('Request 的 signal：两个没带的 Request 各有各的',
               plain.signal === new Request(url).signal, false);
        assert('Request 的 signal：从已有的 Request 构造，跟着它',
               new Request(carrying).signal === owner.signal, true);
        assert('Request 的 signal：init 里带了就用 init 的',
               new Request(carrying, { signal: other.signal }).signal === other.signal, true);
        assert('Request 的 signal：init 里是 undefined 视为没带',
               new Request(carrying, { signal: undefined }).signal === owner.signal, true);
        const dropped = new Request(carrying, { signal: null });
        assert('Request 的 signal：init 里写 null 是去掉', dropped.signal === owner.signal, false);
        assert('Request 的 signal：clone() 保留', carrying.clone().signal === owner.signal, true);
        assert('Request 的 signal：不是 AbortSignal 抛 TypeError',
               // @ts-expect-error signal only accepts AbortSignal
               thrownName(() => new Request(url, { signal: {} })), 'TypeError');
        assert('Request 的 signal：只读，写了抛 TypeError',
               // @ts-expect-error signal is read-only
               thrownName(() => { carrying.signal = other.signal; }), 'TypeError');
        owner.abort();
        assert('Request 的 signal：中止之后从 Request 上读到的也是中止的', carrying.signal.aborted, true);
        assert('Request 的 signal：去掉之后不跟着原来的中止', dropped.signal.aborted, false);
        // A wrong signal for fetch: like any other argument error, it gives a rejected Promise
        // rather than throwing on the spot
        assert('fetch 的 signal 不是 AbortSignal：返回被拒绝的 Promise（TypeError），不当场抛',
               await (async () => {
                 let promise;
                 // @ts-expect-error signal only accepts AbortSignal
                 try { promise = fetch(url, { signal: 1 }); }
                 catch (err) { return '当场抛了 ' + /** @type {Error} */ (err).name; }
                 return promise.then(() => '兑现了', (err) => 'rejected: ' + err.name);
               })(), 'rejected: TypeError');
      }

      // --- Sending: what the server receives ---
      //
      // httpbin's /post echoes the received body in data; bytes that aren't valid UTF-8 are echoed
      // as a data: URL (base64). The base64 of 0,255,16,128 is AP8QgA==
      const base = 'https://httpbin.org';
      /**
       * @param {string} label
       * @param {RequestInit} init
       * @param {(echo: any) => void} check
       */
      const post = async (label, init, check) => {
        const reply = await fetch(base + '/post', { method: 'POST', ...init });
        if (!reply.ok) {
          console.log('  ! ' + label + '：httpbin 回了 ' + reply.status + '，这一条未验证');
          return;
        }
        check(await reply.json());
      };
      await post('字符串 body', { body: 'hello' }, (echo) => {
        assert('发送：字符串 body 到了服务器', echo.data, 'hello');
        assert('发送：字符串 body 的 Content-Type', echo.headers['Content-Type'], 'text/plain;charset=UTF-8');
      });
      await post('类型数组 body',
                 { body: raw, headers: { 'Content-Type': 'application/octet-stream' } }, (echo) => {
        assert('发送：类型数组的字节原样到了服务器',
               echo.data, 'data:application/octet-stream;base64,AP8QgA==');
      });
      await post('Blob body', { body: new Blob([raw], { type: 'application/x-nacre' }) }, (echo) => {
        assert('发送：Blob 的字节原样到了服务器',
               echo.data, 'data:application/octet-stream;base64,AP8QgA==');
        assert('发送：Blob 的 type 成了 Content-Type', echo.headers['Content-Type'], 'application/x-nacre');
      });
      await post('ArrayBuffer body，不给 Content-Type', { body: raw.buffer }, (echo) => {
        // The Web sends no Content-Type in this case. This measures what the system actually sends
        console.log('  ✓ 实测：ArrayBuffer body 不给 Content-Type 时，服务器看到的是',
                    JSON.stringify(echo.headers['Content-Type']), '，data =', JSON.stringify(echo.data),
                    '，form =', JSON.stringify(echo.form));
      });
      const prepared = new Request(base + '/post', { method: 'POST', body: 'via request' });
      const viaRequest = await fetch(prepared);
      if (viaRequest.ok) {
        assert('发送：fetch(Request 对象) 带上了它的 body', (await viaRequest.json()).data, 'via request');
      } else {
        console.log('  ! fetch(Request 对象)：httpbin 回了 ' + viaRequest.status + '，这一条未验证');
      }
    } catch (err) {
      console.log('  ✗ 「本地 body」用例整体出错:', err && /** @type {Error} */ (err).message);
    } finally {
      console.log('--- fetch：本地 body 跑完 ---');
    }
  })();
}
