// Acceptance for step 1: the engine can run JS, and console output goes into logcat by level.
// android/scripts/run-device.sh judges by the lines below
console.log('JS 跑起来了', typeof globalThis, 1 + 1);
console.log('严格模式', (function () { return this === undefined; })());
console.warn('警告', 1);
console.error('出错', [1, 2]);
console.log('结束');
