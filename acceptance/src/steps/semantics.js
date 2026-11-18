// Basic semantics: the bytes read from a Blob are an independent copy; removing listeners during
// dispatch and listeners that throw behave as in Chrome.
//
// These come from an external review, and were all reproduced in the runtime with a probe first:
//   - Changing the buffer read by blob.arrayBuffer() changed the Blob's own content
//   - Removing the second listener in the first one, the second was still called
//   - An exception thrown by a listener only went to the console; application's error event didn't
//     receive it

const text = (/** @type {ArrayBuffer} */ buffer) =>
  String.fromCharCode(...new Uint8Array(buffer));

/** @param {import("../main.js").StepContext} ctx */
export function stepSemantics(ctx) {
  const { assert } = ctx;
  ctx.section('基础语义：Blob 的字节、事件的派发（没有界面，看日志）', 8);
  console.log('  --- 基础语义：事件派发中移除监听器 ---');

  // ===================================================================
  // 1. Removal during dispatch: a listener removed before its turn is no longer called (what Chrome
  //    does)
  {
    const target = new EventTarget();
    /** @type {string[]} */
    const order = [];
    const second = () => { order.push('second'); };
    target.addEventListener('x', () => { order.push('first'); target.removeEventListener('x', second); });
    target.addEventListener('x', second);
    target.addEventListener('x', () => { order.push('third'); });
    target.dispatchEvent(new Event('x'));
    assert('前一个监听器移除了后一个：后一个不再被调', order.join(','), 'first,third');
    order.length = 0;
    target.dispatchEvent(new Event('x'));
    assert('下一次派发它也不在', order.join(','), 'first,third');
  }
  {
    // Removing itself: this round runs to completion as usual; it's not there next round
    const target = new EventTarget();
    let calls = 0;
    const self = () => { calls++; target.removeEventListener('x', self); };
    target.addEventListener('x', self);
    target.dispatchEvent(new Event('x'));
    target.dispatchEvent(new Event('x'));
    assert('监听器里移除自己：只跑这一次', calls, 1);
  }
  {
    // Removed and then the same function added back: that's a new registration, not on this round's
    // list
    const target = new EventTarget();
    /** @type {string[]} */
    const order = [];
    const second = () => { order.push('second'); };
    let swapped = false;
    target.addEventListener('x', () => {
      order.push('first');
      // Swap only once, in the first round. Swapping every round, the second would be swapped out
      // just in time every round and never get its turn
      if (swapped) return;
      swapped = true;
      target.removeEventListener('x', second);
      target.addEventListener('x', second);
    });
    target.addEventListener('x', second);
    target.dispatchEvent(new Event('x'));
    assert('移除之后当场加回去：这一轮不调', order.join(','), 'first');
    order.length = 0;
    target.dispatchEvent(new Event('x'));
    assert('下一轮照常调', order.join(','), 'first,second');
  }
  {
    // Added during dispatch: not called this round (it always worked this way; guard it so it
    // doesn't break)
    const target = new EventTarget();
    /** @type {string[]} */
    const order = [];
    let added = false;
    target.addEventListener('x', () => {
      order.push('first');
      if (!added) { added = true; target.addEventListener('x', () => { order.push('late'); }); }
    });
    target.dispatchEvent(new Event('x'));
    assert('派发中新加的监听器：这一轮不调', order.join(','), 'first');
    order.length = 0;
    target.dispatchEvent(new Event('x'));
    assert('下一轮调', order.join(','), 'first,late');
  }
  {
    // A once listener removed before its turn
    const target = new EventTarget();
    /** @type {string[]} */
    const order = [];
    const once = () => { order.push('once'); };
    target.addEventListener('x', () => { order.push('first'); target.removeEventListener('x', once); });
    target.addEventListener('x', once, { once: true });
    target.dispatchEvent(new Event('x'));
    assert('once 的监听器轮到之前被移除：不调', order.join(','), 'first');
  }
  {
    // Dispatching again on the same target inside a listener: the inner dispatch sees the list as
    // it is at that moment
    const target = new EventTarget();
    /** @type {string[]} */
    const order = [];
    let depth = 0;
    const second = () => { order.push('second@' + depth); };
    target.addEventListener('x', () => {
      order.push('first@' + depth);
      if (depth === 0) {
        depth = 1;
        target.removeEventListener('x', second);
        target.dispatchEvent(new Event('x'));
        depth = 0;
      }
    });
    target.addEventListener('x', second);
    target.dispatchEvent(new Event('x'));
    assert('嵌套派发：外层移除了的，里外两层都不调', order.join(','), 'first@0,first@1');
  }

  // ===================================================================
  // 2. A listener throws: the other listeners run as usual, and the exception is reported through
  //    application's error event
  console.log('  --- 基础语义：监听器抛异常 ---');
  /** @type {ErrorEvent[]} */
  const reported = [];
  const collect = (/** @type {Event} */ e) => {
    reported.push(/** @type {ErrorEvent} */ (e));
    e.preventDefault();   // no default Uncaught log line
  };
  application.addEventListener('error', collect);
  {
    const target = new EventTarget();
    /** @type {string[]} */
    const order = [];
    const boom = new Error('监听器里故意抛的');
    target.addEventListener('x', () => { order.push('first'); throw boom; });
    target.addEventListener('x', () => { order.push('second'); });
    let returned;
    let thrownOut = false;
    try { returned = target.dispatchEvent(new Event('x')); } catch { thrownOut = true; }
    assert('一个监听器抛了：后面的照常跑', order.join(','), 'first,second');
    assert('异常不从 dispatchEvent 冒出来', thrownOut, false);
    assert('dispatchEvent 照常返回 true', returned, true);
    assert('dispatchEvent 返回之前，error 事件已经派发了', reported.length, 1);
    assert('error 事件带着抛出来的那个对象', reported.length > 0 && reported[0].error === boom, true);
    assert('message 里有异常的文字', reported.length > 0 && reported[0].message.includes('监听器里故意抛的'), true);
    assert('事件是 ErrorEvent', reported.length > 0 && reported[0] instanceof ErrorEvent, true);
  }
  {
    reported.length = 0;
    const target = new EventTarget();
    target.addEventListener('x', () => { throw '抛的不是 Error 对象'; });   // eslint-disable-line no-throw-literal
    target.dispatchEvent(new Event('x'));
    assert('抛的不是 Error 对象：照样报，error 就是那个值',
           reported.length === 1 && reported[0].error, '抛的不是 Error 对象');
  }
  {
    // Both listeners throw: each is reported once, in the order of the listeners
    reported.length = 0;
    const target = new EventTarget();
    target.addEventListener('x', () => { throw new Error('甲'); });
    target.addEventListener('x', () => { throw new Error('乙'); });
    target.dispatchEvent(new Event('x'));
    assert('两个监听器都抛：报两次，先后和监听器一致',
           reported.map((e) => /** @type {Error} */ (e.error).message).join(','), '甲,乙');
  }
  {
    // Events on native objects too (controls' events are dispatched by native, through the same
    // dispatchEvent)
    reported.length = 0;
    const button = UIButton.buttonWithType('system');
    let after = 0;
    button.addEventListener('touchupinside', () => { throw new Error('按钮的监听器抛的'); });
    button.addEventListener('touchupinside', () => { after++; });
    button.dispatchEvent(new Event('touchupinside'));
    assert('原生对象上的监听器抛了：照样报、后面的照常跑',
           reported.length + ',' + after, '1,1');
  }
  {
    // error's own listener throws: it must not loop back forever
    reported.length = 0;
    let faulty = 0;
    const bad = () => { faulty++; throw new Error('error 的监听器自己抛的'); };
    application.addEventListener('error', bad);
    const target = new EventTarget();
    target.addEventListener('x', () => { throw new Error('起因'); });
    target.dispatchEvent(new Event('x'));
    application.removeEventListener('error', bad);
    assert('error 的监听器自己抛：只被调一次，没有绕回来', faulty, 1);
    assert('别的 error 监听器照常收到起因', reported.some((e) => /** @type {Error} */ (e.error).message === '起因'), true);
  }
  application.removeEventListener('error', collect);

  // ===================================================================
  // 3. The bytes read from a Blob are an independent copy
  return (async () => {
    console.log('  --- 基础语义：Blob 读出的字节 ---');
    const blob = new Blob(['hello']);
    const first = await blob.arrayBuffer();
    assert('读出来的内容', text(first), 'hello');
    new Uint8Array(first)[0] = 0x58;   // 'X'
    assert('改了读出来的缓冲区：Blob 自己的内容不变', await blob.text(), 'hello');
    const second = await blob.arrayBuffer();
    assert('第二次读出来的还是原来的内容', text(second), 'hello');
    assert('两次读出来的是两个对象', first === second, false);
    new Uint8Array(second)[1] = 0x59;   // 'Y'
    assert('改第二次读出的：第一次读出的不跟着变', text(first), 'Xello');
    assert('改过的缓冲区自己留着改动', text(second), 'hYllo');
    assert('Blob 的 size 不变', blob.size, 5);

    const fromBytes = new Blob([new Uint8Array([1, 2, 3, 4])]);
    const bytes = new Uint8Array(await fromBytes.arrayBuffer());
    bytes.fill(9);
    assert('从字节建的 Blob：改读出的缓冲区不影响它',
           Array.from(new Uint8Array(await fromBytes.arrayBuffer())).join(','), '1,2,3,4');

    // A Response constructed ourselves, whose body is a Blob: what's read is also independent
    const viaResponse = await new Response('AB').blob();
    new Uint8Array(await viaResponse.arrayBuffer())[0] = 0x5a;
    assert('Response 给的 Blob：改读出的缓冲区不影响它', await viaResponse.text(), 'AB');

    // The body of an outgoing request shouldn't be changed either
    const body = new Blob(['payload']);
    new Uint8Array(await body.arrayBuffer()).fill(0x2d);
    assert('读过、改过缓冲区之后，Blob 还能原样再读', await body.text(), 'payload');

    const empty = await new Blob([]).arrayBuffer();
    assert('空的 Blob：读出 0 个字节', empty.byteLength, 0);

    // A bigger one: 1 MB, filled with a pattern; check one byte at the start, the end and the
    // middle
    const big = new Uint8Array(1024 * 1024);
    for (let i = 0; i < big.length; i++) big[i] = i % 251;
    const bigBlob = new Blob([big]);
    const copy = new Uint8Array(await bigBlob.arrayBuffer());
    assert('1 MB 的 Blob：长度', copy.length, 1024 * 1024);
    assert('1 MB 的 Blob：头、中、尾三个字节都对',
           copy[0] + ',' + copy[524288] + ',' + copy[1048575],
           (0 % 251) + ',' + (524288 % 251) + ',' + (1048575 % 251));
    console.log('  --- 基础语义：以上断言跑完 ---');
  })().catch((err) => {
    console.log('  ✗ 基础语义这一步的异步部分中途抛了: ' + (err instanceof Error ? err.message : String(err)));
  });
}
