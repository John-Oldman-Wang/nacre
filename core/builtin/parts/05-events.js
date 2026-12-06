// Event classes: one class per combination of fields.
//
// Same as the Web: MouseEvent has clientX, KeyboardEvent does not. Events with fields are all real
// classes:
//   new XxxEvent(type, init)  fields come from init, with defaults for those not given; cancelable
//                             also comes from init
//   fields are getters on the prototype, not on the instance; writing a read-only one throws
//   TypeError (strict mode) a few fields "the system needs a value for on the spot" are writable
//   (where scrolling stops after release)
//
// Two things live here: the helper that defines event classes, ctx.defineEventClass (the platforms'
// event classes use it too), and the five Web standard ones: CustomEvent, MessageEvent, CloseEvent,
// ErrorEvent, PromiseRejectionEvent. Native sends the class name along with an event, and the
// runtime looks the class up by name in ctx.eventClasses and constructs it.
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
(function (ctx) {
  'use strict';

  const { Event, define } = ctx;

  // Field values are stored on the instance under this Symbol (non-enumerable), and the getters
  // read from here
  const kFields = Symbol('eventFields');
  const eventClasses = new Map();
  const builtinNames = new WeakMap([[Event.prototype, 'Event']]);

  // ---- Field types: values in init are converted per Web IDL (same as other APIs: the API layer
  // accepts loosely) ----
  //   'number'      Number(), throws TypeError if the result is not a finite number
  //   'integer'     same as above, then truncated toward zero
  //   'boolean'     Boolean()
  //   'string'      String(), null gives an empty string
  //   'string?'     String(), null stays null
  //   'array'       iterables are converted to arrays, anything else throws; 'frozenArray' also
  //                 freezes it
  //   'any'         as is
  //   StructName?   CGPoint / CGRect / CGSize / NSRange: a struct or a plain object with all the
  //                 fields (fields converted by the struct's conversion rules); a trailing ? allows
  //                 null
  //   OtherClass?   native objects and runtime classes (UIViewController, NSError...): not
  //                 converted; anything not of that class throws TypeError; a trailing ? allows
  //                 null. The class is looked up on the global object by name, only when used
  const STRUCT_FIELDS = {
    CGPoint: ['x', 'y'], CGSize: ['width', 'height'],
    CGRect: ['x', 'y', 'width', 'height'], NSRange: ['location', 'length'],
  };
  function describe(value) {
    if (value === null) return 'null';
    if (typeof value === 'string') return '"' + value + '"';
    if (typeof value === 'object') {
      const name = value.constructor && value.constructor.name;
      return name ? (/^[AEIO]/i.test(name) ? 'an ' : 'a ') + name : 'an object';
    }
    return String(value);
  }
  function convertField(className, key, type, value, store) {
    const what = className + ': init.' + key;
    if (typeof type === 'function') return type(value, what, store);
    const nullable = type.endsWith('?');
    const base = nullable ? type.slice(0, -1) : type;
    if (value === null && nullable && base !== 'string') return null;
    switch (base) {
      case 'any': return value;
      case 'boolean': return Boolean(value);
      case 'string':
        if (value === null) return nullable ? null : '';
        return String(value);
      case 'number':
      case 'integer': {
        const n = Number(value);
        if (!Number.isFinite(n)) throw new TypeError(what + ' must be a finite number, got ' + describe(value));
        return base === 'integer' ? Math.trunc(n) + 0 : n;
      }
      case 'array':
      case 'frozenArray': {
        if (value === null || typeof value !== 'object' || typeof value[Symbol.iterator] !== 'function') {
          throw new TypeError(what + ' must be an array, got ' + describe(value));
        }
        const array = Array.from(value);
        return base === 'frozenArray' ? Object.freeze(array) : array;
      }
      default: {
        const Cls = globalThis[base];
        if (typeof Cls === 'function' && value instanceof Cls) return value;
        const fields = STRUCT_FIELDS[base];
        if (fields !== undefined && value !== null && typeof value === 'object' &&
            fields.every((f) => f in value)) {
          return new Cls(...fields.map((f) => value[f]));
        }
        throw new TypeError(what + ' must be ' + (nullable ? 'null or ' : '') +
                            (/^[AEIO]/i.test(base) ? 'an ' : 'a ') + base + ', got ' + describe(value));
      }
    }
  }

  /**
   * Defines an event class, puts it on the global object and registers it in ctx.eventClasses.
   * @param {string} name class name
   * @param {Function} Parent parent class (Event or another event class)
   * @param {Record<string, [string, unknown]>} fields this class's own fields: [type, default].
   *   Types are listed above; a default that is a function is called each time to get the value.
   *   undefined in init counts as not given
   * @param {{ writable?: string[], check?: (init: Record<string, unknown>) => void }} [options]
   *   writable: the writable fields (not converted on write; left to the native code that reads
   *   them to validate); check: validates init during construction and throws if it does not meet
   *   the requirements (required fields)
   */
  function defineEventClass(name, Parent, fields, options) {
    const writable = (options && options.writable) || [];
    const check = options && options.check;
    const keys = Object.keys(fields);
    const Cls = {
      [name]: class extends Parent {
        constructor(type, init) {
          let ctorName = name;
          for (let p = new.target && new.target.prototype; p && p !== Object.prototype; p = Object.getPrototypeOf(p)) {
            const builtin = builtinNames.get(p);
            if (builtin !== undefined) {
              ctorName = builtin;
              break;
            }
          }
          if (arguments.length < 1) {
            throw new TypeError("Failed to construct '" + ctorName + "': 1 argument required, but only 0 present.");
          }
          super(type, init);
          const o = init === undefined || init === null ? {} : init;
          if (check) check(o, ctorName);
          if (!Object.prototype.hasOwnProperty.call(this, kFields)) {
            Object.defineProperty(this, kFields, { value: Object.create(null) });
          }
          const store = this[kFields];
          for (const key of keys) {
            const [fieldType, fallback] = fields[key];
            const given = o[key];
            store[key] = given !== undefined
              ? convertField(ctorName, key, fieldType, given, store)
              : (typeof fallback === 'function' ? fallback() : fallback);
          }
        }
      },
    }[name];
    for (const key of keys) {
      const get = function () {
        if (this === null || typeof this !== 'object' || !(kFields in this)) {
          throw new TypeError('Illegal invocation');
        }
        return this[kFields][key];
      };
      const desc = { get, enumerable: true, configurable: true };
      if (writable.includes(key)) {
        desc.set = function (value) {
          if (this === null || typeof this !== 'object' || !(kFields in this)) {
            throw new TypeError('Illegal invocation');
          }
          this[kFields][key] = value;
        };
      }
      Object.defineProperty(Cls.prototype, key, desc);
    }
    builtinNames.set(Cls.prototype, name);
    eventClasses.set(name, Cls);
    define(globalThis, name, Cls);
    return Cls;
  }

  const CustomEvent = defineEventClass('CustomEvent', Event, { detail: ['any', null] });
  const MessageEvent = defineEventClass('MessageEvent', Event, {
    data: ['any', null], origin: ['string', ''], lastEventId: ['string', ''], source: ['any', null],
    ports: ['frozenArray', () => Object.freeze([])],
  });
  const CloseEvent = defineEventClass('CloseEvent', Event, {
    code: ['integer', 0], reason: ['string', ''], wasClean: ['boolean', false],
  });
  const ErrorEvent = defineEventClass('ErrorEvent', Event, {
    message: ['string', ''], filename: ['string', ''], lineno: ['integer', 0], colno: ['integer', 0],
    error: ['any', undefined],
  });
  const PromiseRejectionEvent = defineEventClass('PromiseRejectionEvent', Event, {
    promise: ['any', undefined], reason: ['any', undefined],
  });

  Object.assign(ctx, {
    CloseEvent, CustomEvent, ErrorEvent, MessageEvent, PromiseRejectionEvent,
    defineEventClass, eventClasses,
  });
});
