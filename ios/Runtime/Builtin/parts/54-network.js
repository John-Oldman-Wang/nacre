// Network status: application.network (the Network class, can't be `new`ed).
// The native side is in NacreNetwork.mm; the top of that file explains why it is built this way.
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    EventTarget,
    defineNativeClass,
    kSubscribe,
    nativeClassObject,
    nativeGet,
    nativeOnly,
    own,
    requireNative,
    subscribeNative,
  } = ctx;

  defineNativeClass('Network', class Network extends EventTarget {
    constructor() { nativeOnly(new.target); }
    /** Whether it is connected: the system reports a usable network path */
    get isConnected() { requireNative(this, 'isConnected'); return nativeGet(this, 'isConnected'); }
    /**
     * The kind of network in use: 'wifi' | 'cellular' | 'wired' | 'other'; 'none' when disconnected
     */
    get type() { requireNative(this, 'type'); return nativeGet(this, 'type'); }
    /** Metered: cellular data, Personal Hotspot */
    get isExpensive() { requireNative(this, 'isExpensive'); return nativeGet(this, 'isExpensive'); }
    // Only change is recognized: one of the three above changed
    [kSubscribe](type, on) { subscribeNative(this, type, on); }
  });

  // Natively it is an app-level singleton, and application holds its wrapper
  Object.defineProperty(Application.prototype, 'network', {
    configurable: true,
    enumerable: false,
    get() { return own(this, 'network', nativeClassObject('Network', 'shared')); },
  });
})
