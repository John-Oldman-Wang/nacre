// The activity's window: orientation, secure window, brightness, split screen, window focus, the
// screenshot in the recent apps, which sound the volume keys change, closing the activity, moving it
// to the back and reporting it fully drawn; the system bars (activity.windowInsetsController,
// WindowInsetsController); keeping the screen on (view.keepScreenOn). The native side is
// WindowDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Members are added to the existing Activity and View (10-view.js) without
// changing that file.
//
// Following the general rules for binding classes and the way activity.softInputAdjust was done:
// - Window settings are properties on the activity; there is no Window object. requestedOrientation,
//   isSecure and screenBrightness are only changed by JS, so they have no change events. A
//   misspelled enum name logs a warning and leaves the value unchanged; a brightness outside 0–1
//   throws RangeError.
// - isInMultiWindowMode is changed by the system; multiwindowmodechange (no data, dispatched on the
//   next turn) tells when. hasWindowFocus likewise, with focus and blur (Web's names for a window
//   gaining and losing focus).
// - recentsScreenshotEnabled (Android 13 and later; missing before) has no getter in Java, so JS
//   keeps it.
// - After the activity is destroyed the properties (and those of its WindowInsetsController) can
//   still be read and written, without effect: the values at the moment of destruction are kept
//   here. Actions (finish, moveTaskToBack, hide…) throw InvalidStateError.
// - Whether a bar is showing is activity.windowInsets.isVisible(type) (09-insets.js); it changes
//   with windowinsetschange.
(function (ctx) {
  'use strict';

  const {
    Activity,
    IGNORE,
    define,
    defineNativeClass,
    defineViewState,
    describeValue,
    enumArgument,
    enumProperty,
    isDestroyed,
    kSubscribe,
    nativeCall,
    nativeCallObject,
    nativeGet,
    nativeOnly,
    nativeClassCallValue,
    nativeSet,
    onActivityRelease,
    subscribeNative,
  } = ctx;
  const { View } = globalThis;

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');

  function destroyedError(what, on) {
    return new ctx.DOMException("Failed to execute '" + what + "' on '" + (on || 'Activity') +
                                "': the activity has been destroyed", 'InvalidStateError');
  }

  // Brightness: null and undefined follow the system; otherwise a number 0–1
  function toBrightness(v) {
    if (v == null) return null;
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError('screenBrightness: expected a finite number or null, got ' + describeValue(v));
    if (n < 0 || n > 1) throw new RangeError('screenBrightness: expected a number between 0 and 1, got ' + n);
    return n;
  }

  // An array of names (a bitmask). Per Web IDL's sequence: must be an iterable object, strings do
  // not count
  function toNameList(v, what) {
    if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': expected an array of names, got ' + describeValue(v));
    }
    return Array.from(v, String);
  }

  // ---- Values kept when the activity is destroyed ----

  const last = new WeakMap();  // Activity -> { requestedOrientation, isSecure, screenBrightness, isInMultiWindowMode }
  const lastBars = new WeakMap();  // WindowInsetsController -> { systemBarsBehavior, systemBarsAppearance }
  const controllers = new WeakMap();  // Activity -> WindowInsetsController
  const activityOf = new WeakMap();  // WindowInsetsController -> Activity

  function controllerOf(activity) {
    let c = controllers.get(activity);
    if (c === undefined) {
      c = nativeCallObject(activity, 'windowInsetsController', []);
      controllers.set(activity, c);
      activityOf.set(c, activity);
    }
    return c;
  }

  onActivityRelease((activity) => {
    last.set(activity, {
      requestedOrientation: nativeGet(activity, 'requestedOrientation'),
      isSecure: nativeGet(activity, 'isSecure'),
      screenBrightness: nativeGet(activity, 'screenBrightness'),
      isInMultiWindowMode: nativeGet(activity, 'isInMultiWindowMode'),
      hasWindowFocus: false,
      volumeControlStream: nativeGet(activity, 'volumeControlStream'),
    });
    const c = controllerOf(activity);
    lastBars.set(c, {
      systemBarsBehavior: nativeGet(c, 'systemBarsBehavior'),
      systemBarsAppearance: Object.freeze(nativeGet(c, 'systemBarsAppearance')),
    });
  });

  // A property on the activity: read from native while it lives, from what was kept afterwards
  function activityProperty(name, convert) {
    return {
      get() {
        const kept = last.get(this);
        return kept !== undefined ? kept[name] : nativeGet(this, name);
      },
      set(value) {
        const v = convert(value);
        if (v === IGNORE) return;
        const kept = last.get(this);
        if (kept !== undefined) kept[name] = v;
        else nativeSet(this, name, v);
      },
      enumerable: true,
      configurable: true,
    };
  }

  Object.defineProperties(Activity.prototype, {
    // Which way the activity wants the screen: 'unspecified' (default: the system decides),
    // 'portrait', 'landscape', 'sensorPortrait'… (Java's SCREEN_ORIENTATION_*). From Android 16, on
    // large screens (600 dp and wider) the system ignores it
    requestedOrientation: activityProperty('requestedOrientation',
      (v) => enumProperty('screenOrientation', v, 'requestedOrientation')),
    // A secure window: comes out black in screenshots, screen recordings and the recent apps
    // screen, and cannot be shown on non-secure displays
    isSecure: activityProperty('isSecure', (v) => Boolean(v)),
    // The screen brightness while this activity is in front, 0 (darkest) to 1; null follows the
    // system
    screenBrightness: activityProperty('screenBrightness', toBrightness),
    // Which sound the volume keys change while this activity is in front: 'music', 'alarm', 'ring'…
    // (Java's AudioManager.STREAM_*); null lets the system decide (by what is playing)
    volumeControlStream: activityProperty('volumeControlStream',
      (v) => (v == null ? null : enumProperty('volumeControlStream', v, 'volumeControlStream'))),
    // Whether this activity's window has focus: false while the notification shade is pulled down or
    // a system dialog (a permission request) is over it, even though the activity is still in front
    hasWindowFocus: {
      get() {
        const kept = last.get(this);
        return kept !== undefined ? kept.hasWindowFocus : nativeGet(this, 'hasWindowFocus');
      },
      enumerable: true,
      configurable: true,
    },
    // Whether the activity is in split screen (or another multi-window mode)
    isInMultiWindowMode: {
      get() {
        const kept = last.get(this);
        return kept !== undefined ? kept.isInMultiWindowMode : nativeGet(this, 'isInMultiWindowMode');
      },
      enumerable: true,
      configurable: true,
    },
    // Shows and hides the system bars, and sets how they look. One per activity
    windowInsetsController: {
      get() { return controllerOf(this); },
      enumerable: true,
      configurable: true,
    },
  });

  // Whether the recent apps screen shows a screenshot of this activity (default true). false shows a
  // blank card there, but unlike isSecure screenshots and screen recordings still work. Android 13
  // and later
  if (nativeClassCallValue('@build', 'hasSdk', [33]) === true) {
    const screenshots = new WeakMap();  // Activity -> boolean, when written
    Object.defineProperty(Activity.prototype, 'recentsScreenshotEnabled', {
      get() {
        const v = screenshots.get(this);
        return v === undefined ? true : v;
      },
      set(value) {
        const v = Boolean(value);
        screenshots.set(this, v);
        if (!isDestroyed(this)) nativeSet(this, 'recentsScreenshotEnabled', v);
      },
      enumerable: true,
      configurable: true,
    });
  }

  // Tells the system the activity's first screen is complete (content loaded, not just the first
  // frame): the system's measure of how long the App takes to start uses it
  define(Activity.prototype, 'reportFullyDrawn', function reportFullyDrawn() {
    if (isDestroyed(this)) throw destroyedError('reportFullyDrawn');
    nativeCall(this, 'reportFullyDrawn', []);
  });

  // Closes the activity: activitydestroy follows. The task stays in the recent apps
  define(Activity.prototype, 'finish', function finish() {
    if (isDestroyed(this)) throw destroyedError('finish');
    nativeCall(this, 'finish', []);
  });
  // Closes the activity and removes its task from the recent apps
  define(Activity.prototype, 'finishAndRemoveTask', function finishAndRemoveTask() {
    if (isDestroyed(this)) throw destroyedError('finishAndRemoveTask');
    nativeCall(this, 'finishAndRemoveTask', []);
  });
  // Moves the activity's task to the back (as if the user went home), without closing it. By
  // default it only works when this is the first activity of its task; with nonRoot: true it works
  // from any activity in the task. true if it moved
  define(Activity.prototype, 'moveTaskToBack', function moveTaskToBack(options) {
    const o = options == null ? {} : options;
    if (!isObject(o)) {
      throw new TypeError("Failed to execute 'moveTaskToBack' on 'Activity': the options are not an object, got " +
                          describeValue(options));
    }
    const nonRoot = Boolean(o.nonRoot);
    if (isDestroyed(this)) throw destroyedError('moveTaskToBack');
    return nativeCall(this, 'moveTaskToBack', [nonRoot]);
  });

  // multiwindowmodechange, focus, blur: native subscribes when the first listener arrives
  const windowEvents = new Set(['multiwindowmodechange', 'focus', 'blur']);
  const baseSubscribe = Activity.prototype[kSubscribe];
  Activity.prototype[kSubscribe] = function (type, on) {
    if (!windowEvents.has(type)) {
      baseSubscribe.call(this, type, on);
      return;
    }
    if (!isDestroyed(this)) subscribeNative(this, type, on);
  };

  // ---- WindowInsetsController ----

  const typesWhat = (method) => "Failed to execute '" + method + "' on 'WindowInsetsController'";
  function toTypes(v, method) {
    const what = typesWhat(method) + ': types';
    return toNameList(v, what).map((n) => enumArgument('controllableInsetsType', n, what));
  }

  class WindowInsetsController {
    constructor() {
      nativeOnly(new.target);
    }

    // Hides these bars: an array of 'statusBars', 'navigationBars', 'captionBar', 'systemBars'
    // (both), 'ime' (the keyboard). The insets change with windowinsetschange
    hide(types) {
      if (arguments.length < 1) throw new TypeError(typesWhat('hide') + ': 1 argument required, but only 0 present.');
      const names = toTypes(types, 'hide');
      if (isDestroyed(activityOf.get(this))) throw destroyedError('hide', 'WindowInsetsController');
      nativeCall(this, 'hide', [names]);
    }
    // Shows these bars again (same names as hide)
    show(types) {
      if (arguments.length < 1) throw new TypeError(typesWhat('show') + ': 1 argument required, but only 0 present.');
      const names = toTypes(types, 'show');
      if (isDestroyed(activityOf.get(this))) throw destroyedError('show', 'WindowInsetsController');
      nativeCall(this, 'show', [names]);
    }

    // How hidden bars come back: 'default' (swiping from the edge brings them back and they stay)
    // or 'showTransientBarsBySwipe' (they come back for a moment over the content, then hide
    // again)
    get systemBarsBehavior() {
      const kept = lastBars.get(this);
      return kept !== undefined ? kept.systemBarsBehavior : nativeGet(this, 'systemBarsBehavior');
    }
    set systemBarsBehavior(value) {
      const name = enumProperty('systemBarsBehavior', value, 'systemBarsBehavior');
      if (name === IGNORE) return;
      const kept = lastBars.get(this);
      if (kept !== undefined) kept.systemBarsBehavior = name;
      else nativeSet(this, 'systemBarsBehavior', name);
    }

    // How the bars look, an array of names: 'lightStatusBars' (dark icons on the status bar, for a
    // light background), 'lightNavigationBars'; from Android 15 also 'lightCaptionBars',
    // 'transparentCaptionBarBackground'. If one name is misspelled, a warning is logged and the
    // whole write has no effect
    get systemBarsAppearance() {
      const kept = lastBars.get(this);
      return kept !== undefined ? kept.systemBarsAppearance : Object.freeze(nativeGet(this, 'systemBarsAppearance'));
    }
    set systemBarsAppearance(value) {
      const names = [];
      for (const n of toNameList(value, 'systemBarsAppearance')) {
        const name = enumProperty('systemBarsAppearance', n, 'systemBarsAppearance');
        if (name === IGNORE) return;
        if (!names.includes(name)) names.push(name);
      }
      const kept = lastBars.get(this);
      if (kept !== undefined) kept.systemBarsAppearance = Object.freeze(names);
      else nativeSet(this, 'systemBarsAppearance', names);
    }
  }
  defineNativeClass('WindowInsetsController', WindowInsetsController);

  // ---- Keeping the screen on ----

  // While this view is showing the screen does not turn off by itself
  defineViewState(View, 'keepScreenOn', {
    order: 960,
    initial: false,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, 'keepScreenOn', value),
  });

  ctx.windowInsetsControllerActivity = (c) => activityOf.get(c);
})
