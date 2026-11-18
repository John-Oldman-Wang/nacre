// The global error outlet: unhandledrejection and error.
//
// This part runs at the top level of the script, so it is imported for its side effects: the
// execution order is the import order in src/main.js.

// ===== Acceptance cases for the global error outlet =====

console.log('--- unhandledrejection ---');
application.addEventListener('unhandledrejection', (e) => {
  // reason is unknown: JS allows rejecting with any value; it isn't guaranteed to be an Error
  const reason = /** @type {any} */ (e.reason);
  const msg = reason && reason.message;
  console.log('✓ 收到 unhandledrejection | reason =', msg,
              '| promise 是 Promise =', e.promise instanceof Promise,
              '| cancelable =', e.cancelable);
  if (String(msg).includes('要抑制')) {
    e.preventDefault();
    console.log('  → 已 preventDefault，下面不该再出现这条的默认日志');
  }
});
Promise.reject(new Error('这条不抑制，默认日志应该还在'));
Promise.reject(new Error('这条要抑制默认日志'));

console.log('--- error ---');
application.addEventListener('error', (e) => {
  console.log('✓ 收到 error | message =', e.message, '| filename =', e.filename,
              '| lineno =', e.lineno, '| cancelable =', e.cancelable);
  console.log('  error 是 Error 实例 =', e.error instanceof Error);
  e.preventDefault();
  console.log('  → 已 preventDefault，不该再出现默认的 Uncaught 日志');
});
