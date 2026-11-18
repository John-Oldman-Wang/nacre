// Local storage
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    defineNativeClass,
    has,
    kSubscribe,
    nativeCall,
    nativeOnly,
    subscribeNative,
  } = ctx;

  // ---------- Local storage ----------
  //
  // NSUserDefaults stores plist values. The JS side validates them level by level before they cross
  // the bridge: without it JSON.stringify would silently turn functions and undefined into null,
  // and null here means "delete", so one wrong type would **silently delete a key**. The native
  // side has a second check (NSPropertyListSerialization), because storing a non-plist object in
  // ObjC throws an NSException, which for us is a crash.
  function plistValue(value, path, seen) {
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
        for (let i = 0; i < value.length; i++) plistValue(value[i], path + '[' + i + ']', seen);
      } else {
        const proto = Object.getPrototypeOf(value);
        if (proto !== Object.prototype && proto !== null) {
          const what = (value.constructor && value.constructor.name) || 'an object';
          throw new TypeError(path + ': only plain objects can be stored, got ' + what);
        }
        for (const k of Object.keys(value)) plistValue(value[k], path + '.' + k, seen);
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

  defineNativeClass('NSUserDefaults', class NSUserDefaults extends NSObject {
    constructor() { nativeOnly(new.target); }

    // objectForKey: / setObject:forKey: are called get / set in JS: ObjC's 10 getters and 5 setters
    // collapse into this pair under dynamic typing; since they have to be rearranged anyway, the
    // word "object" means nothing in JS either (everything in JS is a value). No separate bare
    // mapping is kept, otherwise there would be two ways to write the same thing.
    get(key) {
      return nativeCall(this, 'objectForKey:', [storageKey(key, 'get')]);
    }
    /** Writing null deletes, consistent with ObjC's setObject:nil */
    set(key, value) {
      const k = storageKey(key, 'set');
      if (value === null) { this.remove(k); return; }
      if (value === undefined) {
        throw new TypeError('set: value is undefined; pass null to remove the key');
      }
      plistValue(value, 'set(' + JSON.stringify(k) + ')', new Set());
      nativeCall(this, 'setObject:forKey:', [value, k]);
    }
    remove(key) {
      nativeCall(this, 'removeObjectForKey:', [storageKey(key, 'remove')]);
    }
    /** A key never written but registered through registerDefaults also counts */
    has(key) {
      return this.get(storageKey(key, 'has')) !== null;
    }
    /**
     * Registers "what is read when nothing has been written". Only affects reads, writes nothing to
     * disk, and has to be registered again on every launch
     */
    registerDefaults(table) {
      if (table === null || typeof table !== 'object' || Array.isArray(table)) {
        throw new TypeError('registerDefaults: needs a plain object');
      }
      plistValue(table, 'registerDefaults', new Set());
      nativeCall(this, 'registerDefaults:', [table]);
    }

    // Typed getters. They **behave differently** from get, applying plist type coercion: store the
    // string '42' and integerForKey gives 42 while get gives '42'. So both are kept.
    // Typed setters aren't exposed: a JS number is a double, and setInteger stores the same thing
    // as set; that really would be two ways to write the same thing.
    stringForKey(key) {
      return nativeCall(this, 'stringForKey:', [storageKey(key, 'stringForKey')]);
    }
    integerForKey(key) {
      return nativeCall(this, 'integerForKey:', [storageKey(key, 'integerForKey')]);
    }
    doubleForKey(key) {
      return nativeCall(this, 'doubleForKey:', [storageKey(key, 'doubleForKey')]);
    }
    boolForKey(key) {
      return nativeCall(this, 'boolForKey:', [storageKey(key, 'boolForKey')]);
    }
    arrayForKey(key) {
      return nativeCall(this, 'arrayForKey:', [storageKey(key, 'arrayForKey')]);
    }
    dictionaryForKey(key) {
      return nativeCall(this, 'dictionaryForKey:', [storageKey(key, 'dictionaryForKey')]);
    }
    stringArrayForKey(key) {
      return nativeCall(this, 'stringArrayForKey:', [storageKey(key, 'stringArrayForKey')]);
    }

    // The change event. The native side listens to NSUserDefaultsDidChangeNotification, which
    // **only fires for changes made in this process**
    [kSubscribe](type, on) { subscribeNative(this, type, on); }
  });


})
