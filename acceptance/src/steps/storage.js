// Local storage: application.storage (the standard instance of NSUserDefaults).
//
// The most important check in this section is the **launch counter**: it checks across processes
// that the data "really reached the disk", which no other assertion can replace. Writing and
// reading back within the same run can be satisfied by the in-memory cache.

import { assert, customEventWorks } from '../support.js';

/**
 * @param {string} label
 * @param {() => unknown} fn
 * @param {string} needle
 */
function throws(label, fn, needle) {
  try {
    fn();
    assert(label, '没抛', '抛 ' + needle);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    assert(label, message.includes(needle) ? needle : message, needle);
  }
}

export function stepStorage() {
  console.log('--- 本地存储 ---');
  const storage = application.storage;

  assert('两次读回来是同一个包装', application.storage === storage, true);
  assert('它是 NSUserDefaults', storage instanceof NSUserDefaults, true);

  // ---- First clear what the previous run left, except the counter ----
  for (const k of ['s', 'n', 'b', 'arr', 'obj', 'coerce', 'gone', 'watched']) {
    storage.remove(k);
  }

  // ---- registerDefaults: what's read when nothing has been written ----
  storage.registerDefaults({ theme: 'auto', pageSize: 20 });
  assert('没写过的键读到注册值', storage.get('theme'), 'auto');
  assert('注册过的键 has 为真', storage.has('theme'), true);
  storage.set('theme', 'dark');
  assert('写过之后盖掉注册值', storage.get('theme'), 'dark');
  storage.remove('theme');
  assert('删掉之后又回到注册值', storage.get('theme'), 'auto');

  // ---- Value types ----
  storage.set('s', 'hello');
  storage.set('n', 3.5);
  storage.set('b', true);
  storage.set('arr', [1, 'two', false, [3]]);
  storage.set('obj', { a: 1, nested: { b: ['x'] } });
  assert('字符串', storage.get('s'), 'hello');
  assert('数字', storage.get('n'), 3.5);
  assert('布尔', storage.get('b'), true);
  assert('数组', JSON.stringify(storage.get('arr')), '[1,"two",false,[3]]');
  assert('嵌套对象', JSON.stringify(storage.get('obj')), '{"a":1,"nested":{"b":["x"]}}');

  // ---- null means delete; has and get agree ----
  assert('没有的键 get 给 null', storage.get('gone'), null);
  assert('没有的键 has 为假', storage.has('gone'), false);
  storage.set('gone', 'x');
  assert('写进去之后 has 为真', storage.has('gone'), true);
  storage.set('gone', null);
  assert('写 null 等于删除', storage.get('gone'), null);
  assert('删掉之后 has 为假', storage.has('gone'), false);

  // ---- What can't be stored throws on the spot, not silently ----
  // Without the check, JSON.stringify quietly turns functions and undefined into null, and null
  // here means "delete": writing the wrong type would silently delete a key
  throws('undefined 抛', () => storage.set('x', /** @type {any} */ (undefined)),
         'value is undefined; pass null to remove the key');
  throws('函数抛', () => storage.set('x', /** @type {any} */ (() => {})),
         'function cannot be stored');
  throws('NaN 抛', () => storage.set('x', NaN), 'NaN and Infinity cannot be stored');
  throws('Infinity 抛', () => storage.set('x', Infinity), 'NaN and Infinity cannot be stored');
  throws('Date 抛（第一版不支持）', () => storage.set('x', /** @type {any} */ (new Date())),
         'only plain objects can be stored, got Date');
  throws('原生对象抛', () => storage.set('x', /** @type {any} */ (UIColor.redColor)),
         'only plain objects can be stored, got UIColor');
  throws('嵌套里的函数也抛',
         () => storage.set('x', /** @type {any} */ ({ a: [1, { b: () => {} }] })),
         'set("x").a[1].b: function cannot be stored');
  throws('嵌套的 null 抛（plist 没有 null）',
         () => storage.set('x', /** @type {any} */ ([1, null])),
         'null cannot be stored');
  const loop = /** @type {any} */ ({});
  loop.self = loop;
  throws('循环结构抛', () => storage.set('x', loop), 'circular structures cannot be stored');
  // There's only one check for arbitrary data handed to native: values that can't be stored throw
  // DataCloneError, lone surrogates are rejected too, and object members whose value is undefined
  // count as not written
  /** @param {() => void} fn */
  const errorName = (fn) => {
    try { fn(); return '没抛'; } catch (err) { return err instanceof Error ? err.name : String(err); }
  };
  assert('存不下的值抛 DataCloneError', errorName(() => storage.set('x', NaN)), 'DataCloneError');
  assert('嵌套里存不下的值也抛 DataCloneError',
         errorName(() => storage.set('x', /** @type {any} */ ({ a: [new Date()] }))), 'DataCloneError');
  throws('落单的代理项抛', () => storage.set('x', 'a\ud800'), 'strings with an unpaired surrogate cannot be stored');
  storage.set('undefined-member', /** @type {any} */ ({ a: undefined, b: 1 }));
  assert('对象里值是 undefined 的成员视为没写', JSON.stringify(storage.get('undefined-member')), '{"b":1}');
  storage.remove('undefined-member');
  throws('键不是字符串抛', () => storage.get(/** @type {any} */ (1)), 'key must be a string');
  assert('抛过之后那个键还是空的', storage.has('x'), false);

  // ---- The typed getters coerce, unlike get ----
  storage.set('coerce', '42');
  assert('get 给字符串', storage.get('coerce'), '42');
  assert('integerForKey 强制成数字', storage.integerForKey('coerce'), 42);
  assert('doubleForKey 同样强制', storage.doubleForKey('coerce'), 42);
  // Measured: boolForKey **does no general truthiness conversion**; the string '42' gives false.
  // It only recognizes the 'YES' / 'true' / '1' spellings and non-zero numbers
  assert('实测：boolForKey 对字符串 "42" 给 false', storage.boolForKey('coerce'), false);
  storage.set('bt', true);
  assert('boolForKey 对真布尔给 true', storage.boolForKey('bt'), true);
  storage.set('bt', '1');
  assert('实测：boolForKey 对字符串 "1" 给', storage.boolForKey('bt'), true);
  storage.set('bt', 'YES');
  assert('实测：boolForKey 对字符串 "YES" 给', storage.boolForKey('bt'), true);
  storage.remove('bt');
  assert('stringForKey 给字符串', storage.stringForKey('coerce'), '42');
  assert('arrayForKey 对非数组给 null', storage.arrayForKey('coerce'), null);
  assert('没有的键 integerForKey 给 0 不是 null',
         storage.integerForKey('没有这个键'), 0);
  assert('没有的键 boolForKey 给 false', storage.boolForKey('没有这个键'), false);
  storage.set('arr', ['a', 'b']);
  assert('stringArrayForKey 全是字符串时给数组',
         JSON.stringify(storage.stringArrayForKey('arr')), '["a","b"]');
  storage.set('arr', ['a', 1]);
  assert('stringArrayForKey 混了非字符串给 null', storage.stringArrayForKey('arr'), null);

  // ---- The change event ----
  /** @type {string[]} */
  const changes = [];
  const onChange = (/** @type {Event} */ e) => changes.push(e.type);
  storage.addEventListener('change', onChange);
  storage.set('watched', 1);
  // Native notifications are dispatched on the next turn, so reading right away finds nothing
  assert('事件延后一轮，同步读不到', changes.length, 0);
  // Native dispatch goes through dispatch_async(main_queue), while setTimeout goes through the
  // timer heap; there's no guarantee which comes first, so poll rather than assume "it will surely
  // arrive next turn"
  let turns = 0;
  const waitChange = () => {
    turns++;
    if (changes.length === 0 && turns < 30) { setTimeout(waitChange, 0); return; }
    assert('change 事件到了', changes[0], 'change');
    console.log('  实测：change 事件在第 ' + turns + ' 轮定时器回调时已到达');
    storage.removeEventListener('change', onChange);
    // Record the count at the moment of unsubscribing and compare with that; can't hard-code 1:
    // this notification is **not filtered by sender** (with filtering, not a single one arrives),
    // so every UserDefaults write in the process sends one, and **one per write, not coalesced**.
    // What really needs checking is "it no longer grows after unsubscribing", not "how many in
    // total".
    const atRemoval = changes.length;
    storage.set('watched', 2);
    let after = 0;
    const waitSilence = () => {
      after++;
      if (after < turns + 3) { setTimeout(waitSilence, 0); return; }
      assert('移除监听之后不再增长', changes.length, atRemoval);
      storage.remove('watched');
    };
    setTimeout(waitSilence, 0);
  };
  setTimeout(waitChange, 0);

  assert('不认识的事件名当自定义事件', customEventWorks(storage, 'not-a-real-event'), '收到一次');

  // ---- The launch counter: checking across processes that the data "really reached the disk" ----
  // run-sim.sh only does simctl install and doesn't wipe the App container, so the second run
  // should see 2
  const launches = storage.integerForKey('launchCount') + 1;
  storage.set('launchCount', launches);
  console.log('  ✓ 这是第 ' + launches + ' 次启动' +
              (launches > 1 ? '（上一次的值留住了，确实落盘了）'
                            : '（再跑一次 run-sim.sh 应该看到 2）'));
}
