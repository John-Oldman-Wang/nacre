// The one and only check for arbitrary data handed to native: storage's set, notifications'
// userInfo, native modules' call(), web pages' webContents.send() and scenes'
// UISceneSession.userInfo all call it.
//
// What passes is plain data: strings, finite numbers, booleans, arrays, plain objects (prototype is
// Object.prototype or null). Rejected: functions, Symbols, BigInts, NaN and Infinity, objects that
// are not plain objects (Date, Map, instances of your own classes, wrappers of native objects),
// cycles (an object that is its own ancestor; the same object appearing in two places does not
// count), strings with lone surrogates (cannot be encoded as UTF-8). undefined follows the
// conversion rules: an object member that is undefined counts as not written; when an array element
// or argument is undefined, entry points that accept null treat it as null, and the others reject
// it.
//
// Two relaxations per entry point: nulls (accepts null: native modules, webContents.send; storage
// and the two userInfos are property lists underneath, which have no null), binary (accepts
// ArrayBuffer and its views: native modules only).
//
// Errors throw DataCloneError (a DOMException), with the path in the message, for example
// set("k").items[2]. Following the Web: wherever arbitrary data is handed over (postMessage,
// history.pushState, IndexedDB), this is the error.
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order.
(function (ctx) {
  'use strict';

  /**
   * @param {unknown} value the value to hand to native
   * @param {string} label what this value is called in error messages, for example 'set("k")',
   *   'send: argument 1'
   * @param {{ verb: string, nulls?: boolean, binary?: boolean }} options verb is the verb phrase in
   *   "cannot be ___": 'stored', 'sent', 'passed to a native module'
   */
  function checkPlainData(value, label, options) {
    const { verb, nulls = false, binary = false } = options;
    const allowed = (nulls ? 'null, ' : '') + 'strings, finite numbers, booleans, arrays and plain objects of those' +
      (binary ? ', and ArrayBuffers (or views on them)' : '');
    const fail = (at, why) => {
      throw new ctx.DOMException(at + ': ' + why, 'DataCloneError');
    };
    const ancestors = new Set();

    function visit(item, at) {
      const type = typeof item;
      if (type === 'boolean') return;
      if (type === 'string') {
        if (!item.isWellFormed()) fail(at, 'strings with an unpaired surrogate cannot be ' + verb);
        return;
      }
      if (type === 'number') {
        if (!Number.isFinite(item)) fail(at, 'NaN and Infinity cannot be ' + verb);
        return;
      }
      if (item === null) {
        if (!nulls) fail(at, 'null cannot be ' + verb + '; only ' + allowed);
        return;
      }
      if (type !== 'object') fail(at, type + ' cannot be ' + verb + '; only ' + allowed);
      if (binary && (item instanceof ArrayBuffer || ArrayBuffer.isView(item))) return;
      const isArray = Array.isArray(item);
      if (!isArray) {
        const proto = Object.getPrototypeOf(item);
        if (proto !== Object.prototype && proto !== null) {
          const name = (item.constructor && item.constructor.name) || 'an object that is not a plain object';
          fail(at, 'only plain objects can be ' + verb + ', got ' + name);
        }
      }
      if (ancestors.has(item)) fail(at, 'circular structures cannot be ' + verb);
      ancestors.add(item);
      if (isArray) {
        for (let i = 0; i < item.length; i++) {
          const element = item[i];
          // An array element is undefined: entry points that accept null treat it as null, the
          // others reject it
          if (element === undefined) {
            if (!nulls) fail(at + '[' + i + ']', 'undefined cannot be ' + verb + '; only ' + allowed);
            continue;
          }
          visit(element, at + '[' + i + ']');
        }
      } else {
        for (const key of Object.keys(item)) {
          if (!key.isWellFormed()) fail(at, 'strings with an unpaired surrogate cannot be ' + verb);
          const member = item[key];
          // Following the conversion rules: an object member that is undefined counts as not
          // written
          if (member === undefined) continue;
          visit(member, at + '.' + key);
        }
      }
      ancestors.delete(item);
    }

    // A top-level undefined (an argument) is handled the same as an array element
    if (value === undefined) {
      if (!nulls) fail(label, 'undefined cannot be ' + verb + '; only ' + allowed);
      return;
    }
    visit(value, label);
  }

  ctx.checkPlainData = checkPlainData;
});
