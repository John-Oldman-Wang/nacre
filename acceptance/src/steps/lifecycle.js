// Foreground/background events. Printed when the App is sent to the background and back.
//
// This part runs at the top level of the script, so it is imported for its side effects: the
// execution order is the import order in src/main.js.

// ===== Acceptance cases for foreground/background events (send the App to the background and back)
// =====
for (const type of ['active', 'inactive', 'background', 'foreground']) {
  application.addEventListener(type, (e) => {
    // When the event arrives the environment snapshot should already be updated, so state reads the
    // new value
    console.log('✓ 生命周期事件:', e.type, '| 此刻 state =', application.state);
  });
}
console.log('--- 已监听 active / inactive / background / foreground ---');
