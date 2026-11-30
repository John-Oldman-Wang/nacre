// Local storage: application.storage, whose class is SharedPreferences. The native side is
// StorageDomain.kt.
//
// Values are encoded as JSON and stored in the runtime's own file, and read back with the same type
// they were stored with. The values that can be stored are the same as on iOS: strings, finite
// numbers, booleans, arrays and plain objects, checked level by level here; what cannot be stored
// throws TypeError on the spot, and the old value stays. Without the check, JSON.stringify would
// silently turn functions and undefined into null or drop them.
// Reads and writes are synchronous: when set returns, memory has already been updated, and the
// system writes to disk in the background.
// The change event carries key (null when cleared) and is dispatched on the next turn.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
// Members are added to the existing Application (21-application.js), without changing that file.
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

  // Follows iOS's 18-storage.js: the error messages are word for word the same
  function storableValue(value, path, seen) {
    const t = typeof value;
    if (t === 'string' || t === 'boolean') return;
    if (t === 'number') {
      if (!Number.isFinite(value)) {
        throw new TypeError(path + ': NaN and Infinity cannot be stored');
      }
      return;
    }
    if (value !== null && t === 'object') {
      if (seen.has(value)) throw new TypeError(path + ': circular structures cannot be stored');
      seen.add(value);
      if (Array.isArray(value)) {
        for (let i = 0; i < value.length; i++) storableValue(value[i], path + '[' + i + ']', seen);
      } else {
        const proto = Object.getPrototypeOf(value);
        if (proto !== Object.prototype && proto !== null) {
          const what = (value.constructor && value.constructor.name) || 'an object';
          throw new TypeError(path + ': only plain objects can be stored, got ' + what);
        }
        for (const k of Object.keys(value)) storableValue(value[k], path + '.' + k, seen);
      }
      seen.delete(value);
      return;
    }
    const what = value === null ? 'null' : t;
    throw new TypeError(
      path + ': ' + what + ' cannot be stored; only strings, finite numbers, booleans, ' +
      'arrays and plain objects of those');
  }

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
      storableValue(value, 'set(' + JSON.stringify(k) + ')', new Set());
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
