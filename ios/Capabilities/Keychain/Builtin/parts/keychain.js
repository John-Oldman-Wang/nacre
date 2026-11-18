// The JS half of Keychain.
//
// This is **the capability package's own part**: it isn't in the core but ships with
// NacreKeychain.framework (Builtin/parts/). It is written like the core parts, with the whole
// file one function expression, and the runtime calls it once with the same ctx after all of the
// core parts have run.
//
// So the names destructured here (defineNativeClass, own, Application…) are the interface the
// core gives capability packages: they are put there by Object.assign(ctx, {…}) at the end of
// each core part.
(function (ctx) {
  'use strict';

  const {
    Application,
    defineNativeClass,
    has,
    nativeCallAsync,
    nativeClassObject,
    nativeOnly,
    own,
  } = ctx;

  // ---------- Keychain ----------
  //
  // The same shape as storage, but **all Promises**: Keychain reads and writes go over XPC to
  // securityd, interprocess communication rather than memory access, and they block while the
  // device is locked, while JS is on the main thread.
  //
  // The real difference from storage and the file system is that **security semantics are part of
  // the API**: accessible decides when stored items can be read and whether they survive a move to
  // a new device, and it **can't be changed once stored**.
  function keychainKey(value, what) {
    if (typeof value !== 'string' || value === '') {
      throw new TypeError(what + ': key must be a non-empty string');
    }
    return value;
  }
  function accessibleOf(options, what) {
    const o = options || {};
    if (o.accessible === undefined) return null;   // The native side uses the default
    if (typeof o.accessible !== 'string') {
      throw new TypeError(what + ': accessible must be a string');
    }
    return o.accessible;
  }

  defineNativeClass('Keychain', class Keychain extends NSObject {
    constructor() { nativeOnly(new.target); }

    /** null when the key doesn't exist, not a rejection, consistent with storage.get */
    get(key) {
      return nativeCallAsync(this, 'get', [keychainKey(key, 'get')]);
    }
    /** null when the key doesn't exist */
    getBytes(key) {
      return nativeCallAsync(this, 'getBytes', [keychainKey(key, 'getBytes')]);
    }
    /**
     * accessible defaults to 'whenUnlockedThisDeviceOnly': readable while the device is unlocked,
     * **not migrated to a new device with a backup**. To stay signed in across a phone change, set
     * something else explicitly.
     */
    set(key, value, options) {
      const k = keychainKey(key, 'set');
      if (typeof value !== 'string') {
        throw new TypeError('set: value must be a string; use setBytes for binary');
      }
      return nativeCallAsync(this, 'set', [k, value, accessibleOf(options, 'set')])
        .then(() => undefined);
    }
    setBytes(key, blob, options) {
      const k = keychainKey(key, 'setBytes');
      if (!(blob instanceof Blob)) {
        throw new TypeError('setBytes: the second argument must be a Blob');
      }
      return nativeCallAsync(this, 'setBytes', [k, blob, accessibleOf(options, 'setBytes')])
        .then(() => undefined);
    }
    /** Succeeds even if it didn't exist */
    remove(key) {
      return nativeCallAsync(this, 'remove', [keychainKey(key, 'remove')])
        .then(() => undefined);
    }
    has(key) {
      return nativeCallAsync(this, 'has', [keychainKey(key, 'has')]);
    }
    keys() {
      return nativeCallAsync(this, 'keys', []);
    }
    /** Deletes all items this app has stored */
    clear() {
      return nativeCallAsync(this, 'clear', []).then(() => undefined);
    }
  });

  // application.keychain.
  //
  // The capability package attaches this getter to the prototype itself rather than it being in
  // Application's class body: there the core would know about Keychain, and the capability
  // couldn't be split out. **The property exists only when this package is installed**; without it
  // 'keychain' in application is false, rather than a placeholder that throws when read (which
  // type-checks fine and blows up only at runtime).
  //
  // The descriptor matches a getter written in the class body: non-enumerable, configurable, no
  // setter.
  Object.defineProperty(Application.prototype, 'keychain', {
    configurable: true,
    enumerable: false,
    /** Secure storage for tokens and passwords. All Promises */
    get() {
      return own(this, 'keychain', nativeClassObject('Keychain', 'default'));
    },
  });
})
