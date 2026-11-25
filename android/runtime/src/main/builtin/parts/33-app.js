// App layer: application's package info, openURL(), trimmemory; the lifecycle, back,
// configuration and being opened by a link of activity (the App's only activity). The native side
// is AppDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Members are added to the existing Application (21-application.js) and Activity (10-view.js),
// without changing those two files.
(function (ctx) {
  'use strict';

  const {
    Application,
    Event,
    application,
    define,
    defineEventClass,
    kSubscribe,
    nativeCallAsync,
    nativeClassCallValue,
    nativeGet,
    nativeSet,
    subscribeNative,
    toText,
  } = ctx;

  // The activity class defined in 10-view.js. App code has not run yet, so the global is still it
  const Activity = globalThis.Activity;

  // ---- Event classes ----

  // The predictive back gesture: start and progress. progress is 0 to 1; touchX and touchY are the
  // finger's position in the window, in pixels; swipeEdge is which edge it slid in from ('left',
  // 'right', or 'none' when there is no edge, such as pressing the back key)
  const BackEvent = defineEventClass('BackEvent', Event, {
    progress: ['number', 0],
    touchX: ['number', 0],
    touchY: ['number', 0],
    swipeEdge: ['string', 'none'],
  });

  // Memory warning. level follows ComponentCallbacks2's TRIM_MEMORY_ constants: prefix removed,
  // first letter lowercased
  const TrimMemoryEvent = defineEventClass('TrimMemoryEvent', Event, {
    level: ['string', ''],
  });

  // Opened by a link while running. url is the address the intent carries, as is
  const OpenURLEvent = defineEventClass('OpenURLEvent', Event, {
    url: ['string', ''],
  });

  // ---- Configuration: a configuration snapshot from the system ----

  const kToken = Symbol('configuration');
  const configurationFields = ['orientation', 'screenWidthDp', 'screenHeightDp', 'smallestScreenWidthDp',
                               'densityDpi', 'fontScale', 'isNightModeActive', 'locales', 'layoutDirection'];

  class Configuration {
    #values;
    constructor(token, values) {
      if (token !== kToken) throw new TypeError('Illegal constructor: Configuration is given by the system');
      this.#values = values;
    }
    // One read-only getter per field. Written inside the class (a static block) so that #values
    // is visible
    static {
      for (const name of configurationFields) {
        Object.defineProperty(this.prototype, name, {
          get() { return this.#values[name]; },
          enumerable: true,
          configurable: true,
        });
      }
    }
  }

  function makeConfiguration(raw) {
    const values = Object.create(null);
    for (const name of configurationFields) values[name] = raw[name];
    values.locales = Object.freeze(raw.locales.slice());
    return Object.freeze(new Configuration(kToken, values));
  }

  // ---- Members on activities ----

  // Events native actually dispatches. Other names (create, destroy…) are JS's own custom events
  const appActivityEvents = new Set(['start', 'resume', 'pause', 'stop', 'back', 'backstart',
                                     'backprogress', 'backcancel', 'configurationchange', 'openurl']);
  const baseSubscribe = Activity.prototype[kSubscribe];
  Activity.prototype[kSubscribe] = function (type, on) {
    if (appActivityEvents.has(type)) subscribeNative(this, type, on);
    else baseSubscribe.call(this, type, on);
  };

  Object.defineProperties(Activity.prototype, {
    // Lifecycle state, AndroidX's Lifecycle.State in lowercase: initialized, created, started,
    // resumed, destroyed. Only the system can change it; changes come with the four events start,
    // resume, pause, stop
    lifecycleState: {
      get() { return nativeGet(this, 'lifecycleState'); },
      enumerable: true, configurable: true,
    },
    // The URL carried by the intent that launched this activity, null if none. Does not change when
    // the App is opened again while running (that is the openurl event)
    launchURL: {
      get() { return nativeGet(this, 'launchURL'); },
      enumerable: true, configurable: true,
    },
    // A snapshot of screen orientation, size, font scale, dark mode, locale…; each read is a new
    // snapshot. Changes come with configurationchange
    configuration: {
      get() { return makeConfiguration(nativeGet(this, 'configuration')); },
      enumerable: true, configurable: true,
    },
    // Whether the back key and back gesture are handled by JS or left to the system. The system
    // needs to know before the gesture starts, so set it in advance. Only JS changes it, so there
    // is no change event
    handlesBack: {
      get() { return nativeGet(this, 'handlesBack'); },
      set(value) { nativeSet(this, 'handlesBack', Boolean(value)); },
      enumerable: true, configurable: true,
    },
  });

  // ---- Members on application ----

  let packageInfo = null;
  function info() {
    if (packageInfo === null) packageInfo = nativeClassCallValue('@application', 'packageInfo', []);
    return packageInfo;
  }

  Object.defineProperties(Application.prototype, {
    // Package info. Does not change while the app runs; no change event
    packageName: { get() { return info().packageName; }, enumerable: true, configurable: true },
    versionName: { get() { return info().versionName; }, enumerable: true, configurable: true },
    versionCode: { get() { return info().versionCode; }, enumerable: true, configurable: true },
  });

  // Hand a URL to the system to open (ACTION_VIEW). Resolves to true if opened; resolves to false
  // if no app can handle it, without rejecting
  define(Application.prototype, 'openURL', function openURL(url) {
    if (arguments.length < 1) {
      throw new TypeError("Failed to execute 'openURL' on 'Application': 1 argument required, but only 0 present.");
    }
    return nativeCallAsync(this.activity, 'openURL', [toText(url)]);
  });

  // Memory warnings concern the whole App, so they live on application. application has no native
  // object; native dispatches them on the activity (internal name @trimmemory), and they are
  // forwarded here
  const forwardTrimMemory = (e) => {
    application.dispatchEvent(new TrimMemoryEvent('trimmemory', { level: e.level }));
  };
  Application.prototype[kSubscribe] = function (type, on) {
    if (type !== 'trimmemory') return;
    const activity = this.activity;
    if (on) {
      activity.addEventListener('@trimmemory', forwardTrimMemory);
      subscribeNative(activity, '@trimmemory', true);
    } else {
      subscribeNative(activity, '@trimmemory', false);
      activity.removeEventListener('@trimmemory', forwardTrimMemory);
    }
  };

  define(globalThis, 'Configuration', Configuration);
})
