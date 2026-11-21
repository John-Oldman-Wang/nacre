// Upper-layer classes do not inherit from NSObject.
//
// NSObject belongs to the lower layer: iOS's class hierarchy is mapped as it is. The upper-layer
// APIs we define ourselves (the Web-standard WebSocket, WebContents / Session modeled on Electron,
// the objects on application) should not carry ObjC concepts: those that dispatch events inherit
// directly from EventTarget, those that do not inherit from nothing. Lower-layer classes still
// inherit from NSObject.

/** @param {() => void} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : String(err);
  }
}

/** @param {import("../main.js").StepContext} ctx */
export function stepUpperLayer(ctx) {
  const { assert } = ctx;
  console.log('--- 上层的类不继承 NSObject ---');
  const web = new WebView();
  const socket = new WebSocket('wss://echo.websocket.org');
  socket.close();
  // Those that dispatch events: inherit directly from EventTarget
  /** @type {[string, Function, unknown][]} */
  const withEvents = [
    ['WebSocket', WebSocket, socket],
    ['Network', Network, application.network],
    ['WebContents', WebContents, web.webContents],
  ];
  for (const [name, cls, instance] of withEvents) {
    assert('上层：' + name + ' 的父类是 EventTarget',
           Object.getPrototypeOf(cls.prototype) === EventTarget.prototype, true);
    assert('上层：' + name + ' 的实例不是 NSObject', instance instanceof NSObject, false);
    assert('上层：' + name + ' 的实例是 EventTarget', instance instanceof EventTarget, true);
  }
  // Those that do not dispatch events: inherit from nothing, like the Web's Storage and Crypto
  /** @type {[string, Function, unknown][]} */
  const withoutEvents = [
    ['FileSystem', FileSystem, application.fileSystem],
    ['Keychain', Keychain, application.keychain],
    ['NativeModules', NativeModules, application.nativeModules],
    ['Session', Session, web.webContents.session],
    ['Blob', Blob, new Blob(['x'])],
  ];
  for (const [name, cls, instance] of withoutEvents) {
    assert('上层：' + name + ' 不继承任何类',
           Object.getPrototypeOf(cls.prototype) === Object.prototype, true);
    assert('上层：' + name + ' 的实例不是 NSObject', instance instanceof NSObject, false);
    assert('上层：' + name + ' 的实例不是 EventTarget', instance instanceof EventTarget, false);
    assert('上层：' + name + ' 没有 addEventListener',
           typeof /** @type {any} */ (instance).addEventListener, 'undefined');
  }
  // Native classes may not be subclassed. That is normally blocked in NSObject's constructor;
  // WebSocket doesn't go through it, so it has to block it itself
  class MySocket extends WebSocket {}
  assert('上层：继承 WebSocket 在 new 时抛', thrown(() => new MySocket('wss://echo.websocket.org')), 'TypeError');
  class MyBlob extends Blob {}
  assert('上层：继承 Blob 在 new 时抛', thrown(() => new MyBlob(['x'])), 'TypeError');
  // Blob no longer goes through NSObject's construction; its own behavior is unchanged: it can be
  // created and its content read
  const blob = new Blob(['hello'], { type: 'text/plain' });
  assert('上层：Blob 照常建得出来，size 和 type 对', blob.size + ' ' + blob.type, '5 text/plain');
  // The lower layer is unchanged
  assert('底层：UIView 还是 NSObject', new UIView() instanceof NSObject, true);
  assert('底层：NSUserDefaults（application.storage）还是 NSObject', application.storage instanceof NSObject, true);
}
