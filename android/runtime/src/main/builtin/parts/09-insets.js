// The two value classes for window insets (safe area): Insets and WindowInsets.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// They are a snapshot from the system, not wrappers of native objects: fields are read-only, and
// writing throws TypeError (that is what assigning to a getter-only property does in strict mode);
// JS cannot new them. Names follow Android's android.graphics.Insets and WindowInsets.Type; units
// are dp (may be fractional; native has already converted with the activity's density).
(function (ctx) {
  'use strict';

  const { define } = ctx;
  const kToken = Symbol('insets');

  class Insets {
    #left; #top; #right; #bottom;
    constructor(token, left, top, right, bottom) {
      if (token !== kToken) throw new TypeError('Illegal constructor: Insets is given by the system');
      this.#left = left; this.#top = top; this.#right = right; this.#bottom = bottom;
    }
    get left() { return this.#left; }
    get top() { return this.#top; }
    get right() { return this.#right; }
    get bottom() { return this.#bottom; }
  }

  // One read-only field per inset type. Order and names follow WindowInsets.Type
  const kinds = ['systemBars', 'statusBars', 'navigationBars', 'displayCutout', 'ime',
                 'systemGestures', 'tappableElement'];

  class WindowInsets {
    #values; #visible;
    constructor(token, values, visible) {
      if (token !== kToken) throw new TypeError('Illegal constructor: WindowInsets is given by the system');
      this.#values = values;
      this.#visible = visible;
    }
    // Whether this kind of window (status bar, keyboard…) is showing on screen at the moment of the
    // snapshot, whether or not it overlaps this activity. 'systemBars' is true only when all the
    // bars are showing. The names are the fields above
    isVisible(type) {
      if (arguments.length < 1) {
        throw new TypeError("Failed to execute 'isVisible' on 'WindowInsets': 1 argument required, but only 0 present.");
      }
      const name = String(type);
      if (!kinds.includes(name)) {
        throw new TypeError("Failed to execute 'isVisible' on 'WindowInsets': type has no value " + JSON.stringify(name) +
                            '; expected one of: ' + kinds.join(' / '));
      }
      return this.#visible[name];
    }
    // One read-only field per type. Written inside the class (a static block) so that #values
    // is visible
    static {
      for (const kind of kinds) {
        Object.defineProperty(this.prototype, kind, {
          get() { return this.#values[kind]; },
          enumerable: true,
          configurable: true,
        });
      }
    }
  }

  // One Insets (dp). The animation bounds in 39-insets-animation.js use it too
  const makeInsets = (left, top, right, bottom) => Object.freeze(new Insets(kToken, left, top, right, bottom));

  // Native's { systemBars: [left, top, right, bottom], …, visible: { systemBars: true, … } } →
  // WindowInsets
  function makeWindowInsets(raw) {
    const values = Object.create(null);
    const visible = Object.create(null);
    for (const kind of kinds) {
      values[kind] = makeInsets(...raw[kind]);
      visible[kind] = raw.visible[kind] === true;
    }
    return Object.freeze(new WindowInsets(kToken, values, visible));
  }

  define(globalThis, 'Insets', Insets);
  define(globalThis, 'WindowInsets', WindowInsets);
  Object.assign(ctx, { makeInsets, makeWindowInsets });
})
