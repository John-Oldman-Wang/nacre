// console dispatch, when unhandled rejections are reported, and every property of globalThis.
//
// This part runs at the top level of the script, so it is imported for its side effects: the
// execution order is the import order in src/main.js.

console.log('hello world');

// —— The following are temporary acceptance cases from step 0; delete them once verified and keep
// only the line above ——
// The comment after each line is the expected output.

// Review issue 2: console dispatches by type and never throws into JS
console.log(undefined, null, true, false);        // undefined null true false
console.log(0, -0, 1.5, NaN, Infinity, -1e21);    // 0 -0 1.5 NaN Infinity -1e+21
console.log(42n);                                 // 42n
console.log('裸字符串不加引号');                     // 裸字符串不加引号
console.log(Symbol('x'), Symbol());               // Symbol(x) Symbol()
console.log(function foo() {}, () => {});         // [Function: foo] [Function (anonymous)]
console.log([1, 'two', null]);                    // [1,"two",null]
console.log({ a: 1 });                            // {"a":1}
console.log(new Error('一个错误'));                 // Error: 一个错误 plus a stack trace

// Even an object with toString goes through JSON.stringify (function properties are skipped);
// toString is never called
console.log({ toString() { throw new Error('boom'); } });   // {}

// A getter throws: JSON.stringify fails and it falls back to Object.prototype.toString
console.log({ get a() { throw new Error('boom'); } });      // [object Object]

// Circular reference: JSON.stringify fails and it falls back the same way
const circular = {};
circular.self = circular;
console.log(circular);                                      // [object Object]

// The fallback string conversion throws too: a circular reference + a throwing toString.
// v8::String::Utf8Value's constructor has its own TryCatch inside, so the exception is swallowed
// there and we get a null pointer; that's why it prints <unprintable> rather than <throws on
// toString>.
const hostile = { toString() { throw new Error('boom'); } };
// @ts-expect-error adding a property to an object literal
hostile.self = hostile;
console.log(hostile);                                       // <unprintable>

console.log('console 用例执行完毕，说明前面一条都没有抛异常');

// Review issue 3: unhandled rejections must be reported, handled ones must not
Promise.reject(new Error('这条应该被报告为未处理的拒绝'));
Promise.reject(new Error('这条不应该被报告')).catch(() => {
  console.log('已处理的拒绝：catch 正常执行');
});

// Built-in properties are all non-enumerable and invisible to Object.keys; getOwnPropertyNames is
// needed.
// This list is what the lib setting in types/ is based on: whatever the runtime actually has, the
// type definitions declare.
// Settling unhandled rejections is queued at the tail of the host queue (matching Chromium), so a
// handler attached in setTimeout is in time to suppress the report. This one should not appear in
// the log.
//
// This case is deliberately at the top level and not mixed in with fetch: deferred settling only
// guarantees "after the tasks already queued"; callbacks from concurrent network requests would
// slip in, and then it becomes a race.
const lateRejection = Promise.reject(new Error('这条不该被上报：handler 在 timer 里补上'));
setTimeout(() => lateRejection.catch(() => {}), 0);

console.log('globalThis 的全部属性 =',
            Object.getOwnPropertyNames(globalThis).sort().join(' '));
console.log('这些不存在 =',
            ['setTimeout', 'setInterval', 'queueMicrotask', 'Intl', 'fetch', 'URL',
             'TextEncoder', 'structuredClone', 'WebAssembly', 'SharedArrayBuffer']
              .filter(n => !(n in globalThis)).join(' '));
