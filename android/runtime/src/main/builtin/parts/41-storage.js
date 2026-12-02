// Local storage: application.storage, whose class is SharedPreferences. The native side
// is StorageDomain.kt.
//
// Values are encoded as JSON and stored in the runtime's own file, and read back with the same type
// they were stored with. The values that can be stored are the same as on iOS: strings, finite
// numbers, booleans, arrays and plain objects, checked before storing (core's 07-plain-data.js, the
// single check for arbitrary data handed to native); what cannot be stored throws DataCloneError on
// the spot, and the old value stays. Object members whose value is undefined count as not written.
// Reads and writes are synchronous: when set returns, memory has already been updated, and the
// system writes to disk in the background. The change event carries key (null when cleared) and is
// dispatched on the next turn.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Members are added to the existing Application (21-application.js), without
// changing that file.
(function (ctx) {
  'use strict';

  const {
    Application,
    Event,
    defineEventClass,
    defineNativeClass,
    kSubscribe,
    nativeCall,
    nativeCallObject,
    nativeOnly,
    subscribeNative,
  } = ctx;

  function storageKey(key, what) {
    if (typeof key !== 'string') {
      throw new TypeError(what + ': key must be a string');
    }
    return key;
  }

  // A key was written or removed, or everything was cleared. key is that key, null when cleared
  defineEventClass('SharedPreferencesChangeEvent', Event, {
    key: ['string?', null],
  });

  class SharedPreferences extends EventTarget {
    constructor() {
      super();
      nativeOnly(new.target);
    }

    // The stored value, with the same type it was stored with; null if there is none. Arrays and
    // objects read back as new copies
    get(key) {
      const raw = nativeCall(this, 'get', [storageKey(key, 'get')]);
      if (raw === null) return null;
      try {
        return JSON.parse(raw);
      } catch {
        // Not written by the runtime (someone bypassed the runtime and wrote something else into
        // this file): return the text as is
        return raw;
      }
    }
    // null means remove
    set(key, value) {
      const k = storageKey(key, 'set');
      if (value === null) { nativeCall(this, 'remove', [k]); return; }
      if (value === undefined) {
        throw new TypeError('set: value is undefined; pass null to remove the key');
      }
      ctx.checkPlainData(value, 'set(' + JSON.stringify(k) + ')', { verb: 'stored' });
      nativeCall(this, 'set', [k, JSON.stringify(value)]);
    }
    remove(key) {
      nativeCall(this, 'remove', [storageKey(key, 'remove')]);
    }
    has(key) {
      return nativeCall(this, 'has', [storageKey(key, 'has')]);
    }
    // All keys, a new array each time, in no particular order
    keys() {
      return nativeCall(this, 'keys', []);
    }
    clear() {
      nativeCall(this, 'clear', []);
    }

    [kSubscribe](type, on) {
      if (type === 'change') subscribeNative(this, type, on);
    }
  }
  defineNativeClass('SharedPreferences', SharedPreferences);

  // One per process, requested from native on first read
  let storage = null;
  Object.defineProperty(Application.prototype, 'storage', {
    get() {
      if (storage === null) storage = nativeCallObject(this, 'storage', []);
      return storage;
    },
    enumerable: true,
    configurable: true,
  });
})
