// The JS half of remote notifications: application.remoteNotifications (the RemoteNotifications
// class). The native half is in NacrePush.mm.
//
// This is the capability package's own part: it ships with NacrePush.framework, and the runtime
// calls it once with the same ctx after all of the core parts have run.
//
//   register()      registers with Apple and resolves with the device token (hex)
//   unregister()
//   isRegistered    whether this device is registered right now
//   token           the most recent token obtained since this launch, null if none yet
//   tokenchange     the token changed (including the first time it is obtained). Dispatched on
//                   the next turn, not cancelable
//   push            a silent push arrived. PushEvent: data is the push payload; waitUntil(promise)
//                   makes the system wait for that work to finish (after the Web Push push event)
(function (ctx) {
  'use strict';

  const {
    EventTarget,
    define,
    defineField,
    defineNativeClass,
    internalEventHandlers,
    kSubscribe,
    nativeCall,
    nativeCallAsync,
    nativeClassObject,
    nativeGet,
    nativeOnly,
    own,
    requireNative,
    subscribeNative,
  } = ctx;

  defineNativeClass('RemoteNotifications', class RemoteNotifications extends EventTarget {
    constructor() { nativeOnly(new.target); }
    /**
     * Registers with Apple for push and resolves with the device token (lowercase hex). Rejects
     * when the system refuses, with the reason the system gives
     */
    register() {
      requireNative(this, 'register');
      return nativeCallAsync(this, 'registerForRemoteNotifications', []);
    }
    unregister() { nativeCall(this, 'unregisterForRemoteNotifications', []); }
    get isRegistered() { requireNative(this, 'isRegistered'); return nativeGet(this, 'isRegistered'); }
    get token() { requireNative(this, 'token'); return nativeGet(this, 'token'); }
    // tokenchange, push
    [kSubscribe](type, on) { subscribeNative(this, type, on); }
  });

  const kDispatching = Symbol('push.dispatching');
  const kPromises = Symbol('push.promises');

  // The Web Push push event is an ExtendableEvent: waitUntil can be called only during dispatch
  class PushEvent extends Event {
    constructor(type, init) {
      super(type);
      const o = init == null ? {} : init;
      defineField(this, 'data', o.data === undefined ? {} : o.data);
      this[kDispatching] = false;
      this[kPromises] = [];
    }
    waitUntil(promise) {
      if (!this[kDispatching]) {
        throw new ctx.DOMException('waitUntil must be called while the push event is being dispatched',
                                   'InvalidStateError');
      }
      this[kPromises].push(Promise.resolve(promise));
    }
  }
  define(globalThis, 'PushEvent', PushEvent);

  // Native code dispatches a silent push as the internal event @push on RemoteNotifications,
  // carrying a number and the payload. Here a PushEvent is built and dispatched, and once all the
  // Promises waitUntil received have settled, the result goes back to native code: newData if all
  // fulfilled, failed if any rejected, noData if there were none
  internalEventHandlers.set('@push', (target, payload) => {
    const event = new PushEvent('push', { data: payload.data });
    event[kDispatching] = true;
    try {
      target.dispatchEvent(event);
    } finally {
      event[kDispatching] = false;
    }
    const promises = event[kPromises];
    const finish = (result) => nativeCall(target, 'nacre:finishPush', [payload.id, result]);
    if (promises.length === 0) {
      finish('noData');
      return;
    }
    Promise.allSettled(promises).then((results) => {
      finish(results.some((r) => r.status === 'rejected') ? 'failed' : 'newData');
    });
  });

  // An app-level singleton; application holds its wrapper
  Object.defineProperty(Application.prototype, 'remoteNotifications', {
    configurable: true,
    enumerable: false,
    get() { return own(this, 'remoteNotifications', nativeClassObject('RemoteNotifications', 'shared')); },
  });
})
