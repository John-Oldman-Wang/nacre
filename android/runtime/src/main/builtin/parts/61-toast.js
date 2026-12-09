// Toast: a short line of text the system shows on top of every App for a few seconds, then takes
// away by itself. The native side is ToastDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// - new Toast({ text, duration }): created with options, no activity needed. text and duration are
//   states: JS reads back what was written; they are written through to the Java Toast and handed
//   to the system at show().
// - show and close are plain Events, dispatched on the next turn. Native always sends them.
// - Lifetime: the system holds a toast from show() until it closes it, so the runtime holds the
//   wrapper for the same time (like a running animator or an open WebSocket); otherwise a toast JS
//   keeps no variable for could lose its listeners before close. Adding listeners does not change
//   this.
//   The system tells nothing about a toast it does not take (the App already has 5 in the queue,
//   rate limits, notifications off in the background), and a cancel() of a waiting toast sends no
//   event either. So:
//   - cancel() of a toast that has not shown yet releases it on the spot;
//   - the system's queue is first in, first out, so when a toast shows, every toast handed over
//     before it that has not shown yet was refused or dropped by the system, and is released.
(function (ctx) {
  'use strict';

  const {
    EventTarget,
    IGNORE,
    addEventListenerOn,
    constructNative,
    defineNativeClass,
    enumArgument,
    enumProperty,
    kSubscribe,
    nativeCall,
    nativeClassNames,
    nativeSet,
    nearestNative,
    toText,
  } = ctx;

  const kState = Symbol('toast');
  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');

  function stateOf(toast, what) {
    const state = isObject(toast) ? toast[kState] : undefined;
    if (state === undefined) throw new TypeError(what + ': Illegal invocation');
    return state;
  }

  // Toasts handed to the system and not closed yet: toast → { order of its show(), shown }
  const held = new Map();
  let lastOrder = 0;

  function onShow(e) {
    const toast = e.target;
    const entry = held.get(toast);
    // Released by mistake (cancel() raced with the system showing it): hold it again until close
    if (entry === undefined) {
      held.set(toast, { order: ++lastOrder, shown: true });
      return;
    }
    entry.shown = true;
    for (const [other, { order, shown }] of held) {
      if (!shown && order < entry.order) held.delete(other);
    }
  }
  function onClose(e) {
    held.delete(e.target);
  }

  class Toast extends EventTarget {
    // options: { text (required), duration }
    constructor(options) {
      super();
      const where = "Failed to construct '" + nativeClassNames.get(nearestNative(new.target)) + "'";
      if (arguments.length < 1) throw new TypeError(where + ': 1 argument required, but only 0 present.');
      const dict = options == null ? {} : options;
      if (!isObject(dict)) throw new TypeError(where + ": parameter 1 is not of type 'object'.");
      // Members in dictionary order, as Web IDL reads them
      const duration = dict.duration === undefined
        ? 'short' : enumArgument('toastDuration', dict.duration, where + ': duration');
      if (dict.text === undefined) throw new TypeError(where + ': required member text is undefined.');
      const text = toText(dict.text);
      Object.defineProperty(this, kState, { value: { text, duration } });
      constructNative(this, new.target, 'Toast', [text, duration]);
      // Added before any listener of the user's: on close the toast is released first, so a show()
      // in the user's close listener holds it again
      addEventListenerOn(this, 'show', onShow);
      addEventListenerOn(this, 'close', onClose);
    }

    get text() { return stateOf(this, 'text').text; }
    set text(v) {
      const state = stateOf(this, 'text');
      state.text = toText(v);
      nativeSet(this, 'text', state.text);
    }

    get duration() { return stateOf(this, 'duration').duration; }
    set duration(v) {
      const state = stateOf(this, 'duration');
      const name = enumProperty('toastDuration', v, 'duration');
      if (name === IGNORE) return;
      state.duration = name;
      nativeSet(this, 'duration', name);
    }

    // Into the system's queue. Again while it waits or shows: the system keeps its place and does
    // not show it twice
    show() {
      stateOf(this, 'show');
      const entry = held.get(this);
      if (entry === undefined) held.set(this, { order: ++lastOrder, shown: false });
      // Not shown yet: it may have been refused before, in which case this show() puts it at the
      // end of the queue
      else if (!entry.shown) entry.order = ++lastOrder;
      nativeCall(this, 'show', []);
    }

    // Closes it if it shows (close follows); takes it out of the queue if it waits (no event)
    cancel() {
      stateOf(this, 'cancel');
      const entry = held.get(this);
      if (entry !== undefined && !entry.shown) held.delete(this);
      nativeCall(this, 'cancel', []);
    }

    // Native always sends show and close
    [kSubscribe]() {}
  }
  defineNativeClass('Toast', Toast);
})
