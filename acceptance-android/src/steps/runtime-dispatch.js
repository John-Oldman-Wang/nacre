// Events the runtime dispatches itself, and listeners it registers itself, don't go through the
// object's dispatchEvent / addEventListener / removeEventListener, the same as in browsers: a click
// the browser delivers never calls a dispatchEvent that a custom element overrides; only a call
// written in JS (el.dispatchEvent(...)) does.
//
// Overridden in a subclass (views, lists) or replaced by an own property (signals, the module
// object). Each case also checks that a call written in JS still goes through the override.
// The first half is the same as iOS's acceptance/src/steps/runtime-dispatch.js.

import { TEST_SERVER_ORIGIN } from '../../../acceptance/src/test-server-config.js';

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Waits until check() is true or ms milliseconds have passed; returns the last result
 * @param {() => boolean} check
 * @param {number} ms
 */
async function until(check, ms) {
  const end = Date.now() + ms;
  while (!check() && Date.now() < end) await sleep(20);
  return check();
}

/**
 * The promise's result, or rejects with "超时" after ms milliseconds
 * @template T
 * @param {Promise<T>} promise
 * @param {number} ms
 * @returns {Promise<T>}
 */
function within(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('超时')), ms);
    promise.then((value) => { clearTimeout(timer); resolve(value); },
                 (err) => { clearTimeout(timer); reject(err); });
  });
}

/**
 * A view tall enough to scroll in a ScrollView
 * @param {number} height dp
 */
function tall(height) {
  const content = new View();
  content.minimumHeight = height;
  return content;
}

/**
 * How far the scroll view has really scrolled, in dp, measured on the screen: how far its content
 * sits above its top edge. scrollY can't tell: while the runtime is still waiting for layout it
 * reads back what JS wrote
 * @param {ScrollView} view
 * @param {View} content
 */
function scrolled(view, content) {
  const outer = view.locationInWindow;
  const inner = content.locationInWindow;
  return outer === null || inner === null ? null : Math.round(outer.y - inner.y);
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepRuntimeDispatch(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  console.log('  --- 运行时自己派发事件、登记监听器，不经过对象上的方法 ---');

  // ---- AbortController: abort() dispatches abort on the signal ----
  {
    const controller = new AbortController();
    let replaced = 0;
    controller.signal.dispatchEvent = () => { replaced++; return true; };
    let got = 0;
    controller.signal.addEventListener('abort', () => { got++; });
    controller.abort();
    assert('signal 上换了 dispatchEvent：abort() 照样送到监听器', got, 1);
    assert('abort() 不调换上去的 dispatchEvent', replaced, 0);
    controller.signal.dispatchEvent(new Event('abort'));
    assert('自己调 signal.dispatchEvent 走换上去的那个', replaced + ',' + got, '1,1');
  }

  // ---- once: removed by the dispatch itself ----
  {
    const target = new EventTarget();
    let removes = 0;
    target.removeEventListener = () => { removes++; };
    let calls = 0;
    target.addEventListener('ping', () => { calls++; }, { once: true });
    target.dispatchEvent(new Event('ping'));
    target.dispatchEvent(new Event('ping'));
    assert('换了 removeEventListener：once 的监听器照样只收一次', calls, 1);
    assert('移除 once 的监听器不调换上去的 removeEventListener', removes, 0);
  }

  // ---- A view: native events, and the runtime's own @laidout ----
  {
    class Swallowing extends ScrollView {
      /** @type {string[]} */
      swallowed = [];
      /** @param {Event} event */
      dispatchEvent(event) { this.swallowed.push(event.type); return true; }
    }
    const view = new Swallowing();
    const content = tall(3000);
    view.contentView = content;
    let changes = 0;
    view.addEventListener('layoutchange', () => { changes++; });
    // Can only be set after layout: the runtime waits for its own @laidout event to set it
    view.scrollY = 300;
    activity.contentView = view;
    await until(() => changes > 0, 3000);
    await sleep(300);
    assert('ScrollView 子类覆写了 dispatchEvent：原生的 layoutchange 照样到监听器', changes > 0, true);
    assert('运行时内部的 @laidout 也照样到：排完版真的滚到了 300', scrolled(view, content), 300);
    assert('运行时派发的事件不调覆写的 dispatchEvent', view.swallowed.join(','), '');
    view.dispatchEvent(new Event('custom'));
    assert('自己调 dispatchEvent 走覆写的那个', view.swallowed.join(','), 'custom');
    activity.contentView = null;
  }
  {
    let added = 0;
    class Deaf extends ScrollView {
      addEventListener() { added++; }
    }
    const view = new Deaf();
    const content = tall(3000);
    view.contentView = content;
    view.scrollY = 300;
    activity.contentView = view;
    await sleep(500);
    assert('ScrollView 子类覆写了 addEventListener：运行时照样等到排完版，真的滚到了 300', scrolled(view, content), 300);
    assert('运行时登记自己的监听器不调覆写的 addEventListener', added, 0);
    view.addEventListener();
    assert('自己调 addEventListener 走覆写的那个', added, 1);
    activity.contentView = null;
  }

  // ---- A list: createview and bindview are dispatched on the spot ----
  {
    class QuietList extends RecyclerView {
      /** @type {string[]} */
      swallowed = [];
      /** @param {Event} event */
      dispatchEvent(event) { this.swallowed.push(event.type); return true; }
    }
    const list = new QuietList();
    list.layoutManager = new LinearLayoutManager();
    list.items = ['a', 'b', 'c'];
    let binds = 0;
    list.addEventListener('createview', (e) => {
      const cell = new TextView();
      cell.layout = { width: 'matchParent', height: 48 };
      e.view = cell;
    });
    list.addEventListener('bindview', (e) => {
      /** @type {TextView} */ (e.view).text = String(e.id);
      binds++;
    });
    activity.contentView = list;
    await until(() => binds >= 3, 3000);
    assert('列表子类覆写了 dispatchEvent：createview、bindview 照样到监听器', binds, 3);
    assert('列表的事件不调覆写的 dispatchEvent', list.swallowed.join(','), '');
    activity.contentView = null;
  }

  // ---- A native module's event ----
  {
    const mod = application.nativeModules.get('example');
    let replaced = 0;
    mod.dispatchEvent = () => { replaced++; return true; };
    let got = 0;
    const onTick = () => { got++; };
    mod.addEventListener('tick', onTick);
    mod.call('emit', 'tick', 1);
    await until(() => got > 0, 3000);
    await sleep(50);
    assert('模块对象上换了 dispatchEvent：模块发的事件照样到监听器', got, 1);
    assert('模块发的事件不调换上去的 dispatchEvent', replaced, 0);
    mod.removeEventListener('tick', onTick);
    Reflect.deleteProperty(mod, 'dispatchEvent');
  }

  // ---- fetch listens to the signal it is given ----
  let up = false;
  try {
    const ping = await within(fetch(TEST_SERVER_ORIGIN + '/ping'), 3000);
    const info = await within(ping.json(), 3000);
    up = info !== null && typeof info === 'object' && info.server === 'nacre-acceptance-test-server';
  } catch (err) {
    console.log('    连 ' + TEST_SERVER_ORIGIN + '/ping：' + (err instanceof Error ? err.message : String(err)));
  }
  if (!up) {
    console.log('  ! 本机的测试服务没连上，「fetch 不经过 signal 上的 addEventListener」未验证');
    return;
  }
  {
    const controller = new AbortController();
    let replaced = 0;
    controller.signal.addEventListener = () => { replaced++; };
    // One chunk at once, the next two seconds later: abort while the body is being read. fetch()
    // settles when the headers arrive on Android and with the first byte on iOS; either way the
    // second chunk is still on its way
    let outcome = '';
    try {
      const res = await within(fetch(TEST_SERVER_ORIGIN + '/chunks?count=2&size=8&interval=2000&id=runtime-dispatch',
                                     { signal: controller.signal }), 3000);
      const body = res.arrayBuffer();
      setTimeout(() => controller.abort(), 100);
      outcome = await within(body.then(() => '没中止', (err) => (err instanceof Error ? err.name : String(err))), 4000);
    } catch (err) {
      outcome = '出错：' + (err instanceof Error ? err.message : String(err));
    }
    assert('signal 上换了 addEventListener：fetch 照样能被中止', outcome, 'AbortError');
    assert('fetch 不调换上去的 addEventListener', replaced, 0);
  }
}
