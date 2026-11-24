// Bridge: wrappers of native objects, the ownership mirror, the channels across the bridge,
// argument conversion.
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
//
// Modeled on iOS's 01-bridge.js, keeping only what the first vertical slice uses. The native side
// is NativeBridge.kt in android/runtime: the "pointer" handed to the engine is an id it issues, and
// the same Java object always has the same id, so what arrives here is always the same wrapper.
(function (ctx) {
  'use strict';

  const { define, initWrapper, kHandle, native } = ctx;

  const nativeClasses = Object.create(null);
  // Reverse lookup: class → native class name. Used at construction to tell whether the class being
  // new'ed is one of the runtime's own
  const nativeClassNames = new WeakMap();

  function defineNativeClass(name, cls) {
    nativeClasses[name] = cls;
    nativeClassNames.set(cls, name);
    define(globalThis, name, cls);
    return cls;
  }

  // ---- Ownership mirror ----
  //
  // When native A holds B, A's wrapper also holds B's wrapper: a layout holds its children, an
  // activity holds its content view. Things in the UI have no variable referencing them, and their
  // wrappers and the listeners attached to them are not collected either. This table only serves as
  // a GC root and takes no part in any lookup; reads always go to native
  const ownership = new WeakMap();  // owner wrapper -> Map(edge name -> wrapper | array of wrappers)

  function ownSlot(owner) {
    let slot = ownership.get(owner);
    if (!slot) ownership.set(owner, (slot = new Map()));
    return slot;
  }
  // Single-value edge: owner.name holds value
  function own(owner, name, value) {
    if (value == null) {
      const slot = ownership.get(owner);
      if (slot) slot.delete(name);
    } else {
      ownSlot(owner).set(name, value);
    }
    return value;
  }
  // Multi-value edge: remove one
  function disown(owner, name, value) {
    const slot = ownership.get(owner);
    const list = slot === undefined ? undefined : slot.get(name);
    if (!list) return;
    const i = list.indexOf(value);
    if (i >= 0) list.splice(i, 1);
  }
  // Multi-value edge: add one
  function ownOne(owner, name, value) {
    if (value == null) return;
    const slot = ownSlot(owner);
    const list = slot.get(name);
    if (!list) slot.set(name, [value]);
    else if (!list.includes(value)) list.push(value);
  }

  // ---- Argument conversion: per Web IDL ----

  function describeValue(v) {
    if (v === null) return 'null';
    if (typeof v === 'object' || typeof v === 'function') {
      return (v.constructor && v.constructor.name) || typeof v;
    }
    return typeof v === 'string' ? JSON.stringify(v) : String(v);
  }
  // Non-nullable string: null and undefined give the empty string, anything else String()
  function toText(v) {
    return v == null ? '' : String(v);
  }
  // Nullable string: null and undefined give null, anything else String()
  function toTextOrNull(v) {
    return v == null ? null : String(v);
  }
  // Integer: Number(), then truncated toward zero; not a finite number throws TypeError
  function toInteger(v, where) {
    const n = Number(v);
    if (!Number.isFinite(n)) {
      throw new TypeError(where + ': expected a finite number, got ' + describeValue(v));
    }
    return Math.trunc(n);
  }
  // Must be an instance of a given native class
  function requireInstance(v, Cls, where) {
    if (!(v instanceof Cls) || v[kHandle] === undefined) {
      throw new TypeError(where + ': expected a ' + nativeClassNames.get(Cls) + ', got ' + describeValue(v));
    }
    return v;
  }

  // ---- Across the bridge ----

  // "No native object": created bypassing the constructor (Object.create(X.prototype)); reported as
  // Illegal invocation, same as Chrome
  function requireNative(obj, what) {
    if (obj == null || obj[kHandle] === undefined) throw new TypeError(what + ': Illegal invocation');
  }

  function splitArgs(args) {
    const values = [];
    const handles = [];
    for (const a of args) {
      const isObject = a != null && a[kHandle] !== undefined;
      values.push(isObject ? null : a);
      handles.push(isObject ? a[kHandle] : 0);
    }
    return { values, handles };
  }

  function nativeGet(obj, name) {
    requireNative(obj, name);
    return JSON.parse(native.getProp(obj[kHandle], name));
  }
  // When a write cannot go through, native throws itself. An enum property written with an
  // unrecognized value: native does not throw, it hands back the message, the value is unchanged,
  // and it is logged as a warning (same as iOS)
  function nativeSet(obj, name, value) {
    requireNative(obj, name);
    const warning = native.setProp(obj[kHandle], name, value);
    if (warning !== undefined) console.warn('[Nacre] ' + warning + ', ignored');
  }
  function nativeCall(obj, name, args) {
    requireNative(obj, name);
    const { values, handles } = splitArgs(args);
    return JSON.parse(native.call(obj[kHandle], name, values, handles));
  }
  // Methods that return a Promise: native resolves it after finishing the work in the background
  function nativeCallAsync(obj, name, args) {
    requireNative(obj, name);
    const { values, handles } = splitArgs(args);
    return native.callAsync(obj[kHandle], name, values, handles);
  }
  function nativeCallObject(obj, name, args) {
    requireNative(obj, name);
    const { values, handles } = splitArgs(args);
    const result = native.callObj(obj[kHandle], name, values, handles);
    return result === undefined ? null : result;
  }
  // Class methods whose return value is not a native object (used by core's Intl; the class name
  // NacreIntl is just an address on the bridge)
  function nativeClassCallValue(className, name, args) {
    const { values, handles } = splitArgs(args);
    return JSON.parse(native.classCallValue(className, name, values, handles));
  }
  // Class methods that return a native object (Typeface.create). null stays null
  function nativeClassCallObject(className, name, args) {
    const { values, handles } = splitArgs(args);
    const result = native.classCall(className, name, values, handles);
    return result === undefined ? null : result;
  }
  // Class-level object properties: no instance, located by class name
  function nativeClassObject(className, name) {
    const result = native.classObjProp(className, name);
    return result === undefined ? null : result;
  }
  // Tells native when the listeners for an event type go from none to some, or from some to none.
  // Only notifies; doesn't touch the object's lifetime
  function subscribeNative(target, type, on) {
    requireNative(target, 'addEventListener');
    native.subscribe(target[kHandle], type, on);
  }

  // ---- Construction ----

  // ---- Inheritance at the JS layer ----
  //
  // JS classes can extend native classes, but inheritance exists only at the JS layer: native
  // always creates the nearest native class on the prototype chain, and the native world has no
  // type for the JS subclass. Methods a subclass overrides only take effect for JS's own calls; the
  // system never calls them, and anything the system has to tell JS goes through events. So native
  // holds no JS objects.

  // The native class nearest to cls on the prototype chain (cls itself if it is a native class)
  function nearestNative(cls) {
    let c = cls;
    while (typeof c === 'function' && !nativeClassNames.has(c)) c = Object.getPrototypeOf(c);
    return typeof c === 'function' ? c : undefined;
  }

  // core's built-in scripts (Blob in 23-fetch) call this at construction to block subclassing.
  // Android has JS-layer inheritance, so it does not block: as on the Web, Blob can be subclassed
  function finalCheck() {}

  // Classes only the system can create (Activity, Context): neither they nor their JS
  // subclasses can be new'ed. The wrapper factory does not go through the constructor, so this
  // throws unconditionally
  function nativeOnly(newTarget) {
    const name = nativeClassNames.get(nearestNative(newTarget)) || 'this class';
    throw new TypeError('Illegal constructor: ' + name + ' is created by the system, not by new');
  }

  // Abstract class (ViewGroup): if it is the nearest native class, there is nothing to create
  function abstractOnly(newTarget, cls) {
    if (nearestNative(newTarget) === cls) {
      throw new TypeError(
        'Illegal constructor: ' + nativeClassNames.get(cls) +
        ' is abstract and cannot be constructed; extend a concrete class such as LinearLayout');
    }
  }

  // JS constructs a native object: this comes first, then native creates the object and binds it to
  // this. Every native class on the constructor chain calls this once, and only the level of "the
  // native class nearest to new.target" actually creates it
  function constructNative(wrapper, newTarget, className, args) {
    if (nativeClassNames.get(nearestNative(newTarget)) !== className) return;
    const { values, handles } = splitArgs(args);
    const handle = native.construct(className, values, handles, wrapper);
    if (!handle) throw new TypeError('cannot construct ' + className + ' with these arguments');
    Object.defineProperty(wrapper, kHandle, { value: handle });
  }

  // The path where the native object exists first and the wrapper is created after: the engine
  // finds the class by the class name native gives, without going through the constructor
  native.setWrapperFactory(function (className, handle) {
    const Cls = nativeClasses[className];
    if (Cls === undefined) return null;
    const wrapper = initWrapper(Object.create(Cls.prototype));
    Object.defineProperty(wrapper, kHandle, { value: handle });
    return wrapper;
  });

  // ---- Events from native ----
  //
  // When native dispatches an event it says "which class to create it with" (eventClass, a name
  // registered by core's 05-events.js). When the payload is a dictionary, each entry is a field;
  // when it is not (a string, a Blob), it goes on the field registered for that class, keyed by the
  // event class, not the event name (names like message and error are too generic)
  const payloadField = new Map([
    ['MessageEvent', 'data'],
    ['ErrorEvent', 'message'],
  ]);
  // Fields carried by an event that need converting are registered here: event class name → (init,
  // the object dispatching the event) => init
  const eventFieldConverters = new Map([
    // WebSocket messages: origin is the origin of the connection URL, as on the Web
    ['MessageEvent', (init, socket) => {
      let origin = '';
      try { origin = new ctx.URL(socket.url).origin; } catch (err) { origin = ''; }
      return { ...init, origin };
    }],
  ]);
  // Native always sends the events of these classes, whether or not anyone subscribed
  const alwaysEmitted = new Set(['WebSocket']);

  native.setObjectEventSink(function (wrapper, type, payload, rebuilt, cancelable, answerField,
                                      eventClass) {
    // The wrapper was created just for this dispatch, which means the original was collected, and
    // the listeners attached to it are gone too. This should not happen normally: if native is
    // still dispatching events, someone holds it, yet the mirror has no matching edge
    if (rebuilt && !alwaysEmitted.has(wrapper.constructor.name)) {
      console.warn('[Nacre] ' + wrapper.constructor.name + ' fired "' + type +
                   '" after its JS wrapper was collected; its listeners are gone ' +
                   'and this event was dropped.');
      return false;
    }
    let EventClass = ctx.Event;
    if (typeof eventClass === 'string') {
      const found = ctx.eventClasses.get(eventClass);
      if (found !== undefined) {
        EventClass = found;
      } else {
        console.warn('[Nacre] the native side fired "' + type + '" as ' + eventClass +
                     ', which is not a known event class; dispatching a plain Event');
      }
    }
    let init = {};
    if (payload !== undefined && payload !== null) {
      const field = payloadField.get(eventClass);
      if (field !== undefined) {
        init[field] = payload;
      } else if (typeof payload === 'object' && Object.getPrototypeOf(payload) === Object.prototype) {
        init = { ...payload };
      }
    }
    const convert = eventFieldConverters.get(eventClass);
    if (convert !== undefined) init = convert(init, wrapper);
    init.cancelable = false;
    wrapper.dispatchEvent(new EventClass(type, init));
    // The WebSocket closed: the system no longer holds it, so let go here too. Done after the
    // dispatch, since listeners still use it. A failed connection also ends up here: native always
    // adds a close after error
    if (type === 'close' && ctx.WebSocketClass !== undefined && wrapper instanceof ctx.WebSocketClass) {
      disown(ctx.application, 'webSockets', wrapper);
    }
    return false;
  });

  Object.assign(ctx, {
    abstractOnly,
    constructNative,
    defineNativeClass,
    describeValue,
    disown,
    finalCheck,
    nativeCall,
    nativeCallAsync,
    nativeCallObject,
    nativeClassNames,
    nativeClassCallObject,
    nativeClassCallValue,
    nativeClassObject,
    nativeGet,
    nativeOnly,
    nativeSet,
    own,
    ownOne,
    requireInstance,
    requireNative,
    subscribeNative,
    toInteger,
    toText,
    toTextOrNull,
  });
})
