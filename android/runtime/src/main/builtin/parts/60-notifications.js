// Local notifications: application.notificationManager (NotificationManager), the
// NotificationChannel and ANotification values, and the notificationclick / notificationclose events
// on application. The native side is NotificationDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. application.notificationManager and the two events are added to the existing
// Application (21-application.js, 33-app.js) without changing those files.
//
// - Java's Notification is ANotification here: the Web's Notification has the name.
// - NotificationChannel and ANotification are frozen values checked when they are built: every
//   member reads back what was written (colors as written, lists as frozen copies, data as a fresh
//   copy on every read). data goes through the same check as everything else handed to native.
// - notify(id, notification, { tag }) checks on the spot: id a 32-bit integer (RangeError), from
//   Android 13 the App's manifest must declare POST_NOTIFICATIONS (TypeError), the channel must exist
//   (NotFoundError). Without the runtime permission it does nothing, as in Java.
// - notificationclick: native sends @notificationclick on the activity the tap opened; while someone
//   listens on application, every activity forwards it here with the activity attached (the openurl
//   pattern in 33-app.js). notificationclose is sent by native straight on application, while
//   someone listens. notificationsenabledchange and channelblockchange are on the manager.
(function (ctx) {
  'use strict';

  const {
    Activity,
    Application,
    Event,
    addEventListenerOn,
    application,
    checkPlainData,
    colorArgument,
    colorText,
    define,
    defineEventClass,
    defineNativeClass,
    describeValue,
    dispatchEventOn,
    enumArgument,
    eventClasses,
    kSubscribe,
    nativeCall,
    nativeCallObject,
    nativeClassCallValue,
    nativeGet,
    nativeOnly,
    removeEventListenerOn,
    subscribeNative,
    toInteger,
    toText,
    toTextOrNull,
  } = ctx;

  const hasSdk = (level) => nativeClassCallValue('@build', 'hasSdk', [level]) === true;
  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const failed = (method, on) => "Failed to execute '" + method + "' on '" + on + "'";
  const DEFAULT_SOUND = 'content://settings/system/notification_sound';

  function requireArguments(count, needed, method, on) {
    if (count < needed) {
      throw new TypeError(failed(method, on) + ': ' + needed + ' argument' + (needed > 1 ? 's' : '') +
                          ' required, but only ' + count + ' present.');
    }
  }

  function settled(result) {
    if (result !== null && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, '@error')) {
      const { name, message, exception, detail } = result['@error'];
      const error = new ctx.DOMException(message, name);
      // No exception: Java itself did not fail (it drops the notification), so there is no cause
      if (exception != null) {
        const cause = new Error(detail);
        define(cause, 'name', exception);
        define(error, 'cause', cause);
      }
      throw error;
    }
    return result;
  }

  // A required, non-empty string
  function requiredText(v, what) {
    if (v === undefined) throw new TypeError(what + ' is required');
    const text = toText(v);
    if (text === '') throw new TypeError(what + ' is empty');
    return text;
  }

  function integer(v, what, min, max) {
    const n = toInteger(v, what);
    if (n < min || n > max) throw new RangeError(what + ' must be between ' + min + ' and ' + max + ', got ' + n);
    return n;
  }

  const INT_MAX = 2147483647;
  const INT_MIN = -2147483648;

  // ---- NotificationChannel ----

  // Fields native needs, and a channel as the system reports it; set in the class's static block
  // (private fields are only reachable there)
  let channelPayload;
  let channelFromSystem;

  class NotificationChannel {
    #id;
    #name;
    #importance;
    #description;
    #showBadge;
    #lightColor;
    #vibrationPattern;
    #lockscreenVisibility;
    #bypassDnd;
    #sound;

    constructor(init) {
      const what = "Failed to construct 'NotificationChannel'";
      if (arguments.length < 1) throw new TypeError(what + ': 1 argument required, but only 0 present.');
      const o = init == null ? {} : init;
      if (!isObject(o)) throw new TypeError(what + ': init must be an object, got ' + describeValue(init));
      this.#id = requiredText(o.id, what + ': init.id');
      this.#name = requiredText(o.name, what + ': init.name');
      if (o.importance === undefined) throw new TypeError(what + ': init.importance is required');
      this.#importance = enumArgument('notificationImportance', o.importance, what + ': init.importance');
      this.#description = toTextOrNull(o.description);
      this.#showBadge = o.showBadge === undefined ? true : Boolean(o.showBadge);
      if (o.lightColor == null) {
        this.#lightColor = null;
      } else {
        colorArgument(what + ': init.lightColor', o.lightColor);
        this.#lightColor = toText(o.lightColor);
      }
      if (o.vibrationPattern == null) {
        this.#vibrationPattern = null;
      } else {
        const v = o.vibrationPattern;
        if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') {
          throw new TypeError(what + ': init.vibrationPattern must be an array of durations, got ' + describeValue(v));
        }
        this.#vibrationPattern = Object.freeze(Array.from(v, (ms) =>
          integer(ms, what + ': init.vibrationPattern', 0, Number.MAX_SAFE_INTEGER)));
      }
      // Only the system and the user set these two (Java: "only modifiable by the system"); an App's
      // own channel starts with neither
      this.#lockscreenVisibility = null;
      this.#bypassDnd = false;
      if (o.sound === undefined) {
        this.#sound = DEFAULT_SOUND;
      } else {
        this.#sound = o.sound === null ? null : requiredText(o.sound, what + ': init.sound');
      }
      Object.freeze(this);
    }

    get id() { return this.#id; }
    get name() { return this.#name; }
    get importance() { return this.#importance; }
    get description() { return this.#description; }
    // Whether the launcher may show a dot on the App's icon
    get showBadge() { return this.#showBadge; }
    // The notification light's color, or null for no light
    get lightColor() { return this.#lightColor; }
    // Milliseconds, off and on in turn; null for no vibration, [] for the system's own pattern
    get vibrationPattern() { return this.#vibrationPattern; }
    // How much shows on the lock screen, as the user set it; null leaves it to each notification
    get lockscreenVisibility() { return this.#lockscreenVisibility; }
    // Whether it may still alert in Do Not Disturb, as the user set it
    get bypassDnd() { return this.#bypassDnd; }
    // The sound's address, or null for silence
    get sound() { return this.#sound; }

    static {
      channelPayload = (c) => ({
        id: c.#id,
        name: c.#name,
        importance: c.#importance,
        description: c.#description,
        showBadge: c.#showBadge,
        lightColor: c.#lightColor === null ? null : colorArgument('lightColor', c.#lightColor),
        vibrationPattern: c.#vibrationPattern === null ? null : c.#vibrationPattern.slice(),
        sound: c.#sound,
      });
      channelFromSystem = (raw) => {
        const c = new NotificationChannel({
          ...raw, lightColor: raw.lightColor === null ? null : colorText(raw.lightColor),
        });
        // Frozen already; the private fields stay writable from inside the class
        c.#lockscreenVisibility = raw.lockscreenVisibility;
        c.#bypassDnd = raw.bypassDnd;
        return c;
      };
    }
  }
  define(globalThis, 'NotificationChannel', NotificationChannel);

  // A channel as native reports it -> a NotificationChannel
  function channelOf(raw) {
    return channelFromSystem(raw);
  }

  // ---- ANotification ----

  let notificationPayload;

  function bitmapOption(v, what) {
    if (v == null) return null;
    if (!(v instanceof globalThis.Bitmap)) throw new TypeError(what + ' must be a Bitmap, got ' + describeValue(v));
    return v;
  }

  function styleOf(v, what) {
    if (v == null) return null;
    if (!isObject(v)) throw new TypeError(what + ' must be an object, got ' + describeValue(v));
    const common = { bigContentTitle: toTextOrNull(v.bigContentTitle), summaryText: toTextOrNull(v.summaryText) };
    switch (v.type) {
      case 'bigText':
        return Object.freeze({ type: 'bigText', bigText: toText(v.bigText), ...common });
      case 'bigPicture': {
        if (v.bigPicture == null) throw new TypeError(what + '.bigPicture is required');
        return Object.freeze({ type: 'bigPicture', bigPicture: bitmapOption(v.bigPicture, what + '.bigPicture'), ...common });
      }
      case 'inbox': {
        const lines = v.lines;
        if (!isObject(lines) || typeof lines[Symbol.iterator] !== 'function') {
          throw new TypeError(what + '.lines must be an array of strings, got ' + describeValue(lines));
        }
        return Object.freeze({ type: 'inbox', lines: Object.freeze(Array.from(lines, toText)), ...common });
      }
      default:
        throw new TypeError(what + '.type has no value ' + JSON.stringify(String(v.type)) +
                            '; expected one of: bigText / bigPicture / inbox');
    }
  }

  class ANotification {
    #channelId;
    #contentTitle;
    #contentText;
    #subText;
    #smallIcon;
    #largeIcon;
    #autoCancel;
    #ongoing;
    #onlyAlertOnce;
    #showWhen;
    #when;
    #category;
    #color;
    #number;
    #visibility;
    #publicVersion;
    #timeoutAfter;
    #progress;
    #style;
    #actions;
    #data;

    constructor(options) {
      const what = "Failed to construct 'ANotification'";
      if (arguments.length < 1) throw new TypeError(what + ': 1 argument required, but only 0 present.');
      const o = options == null ? {} : options;
      if (!isObject(o)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
      this.#channelId = requiredText(o.channelId, what + ': options.channelId');
      this.#contentTitle = toTextOrNull(o.contentTitle);
      this.#contentText = toTextOrNull(o.contentText);
      this.#subText = toTextOrNull(o.subText);
      this.#smallIcon = bitmapOption(o.smallIcon, what + ': options.smallIcon');
      this.#largeIcon = bitmapOption(o.largeIcon, what + ': options.largeIcon');
      this.#autoCancel = Boolean(o.autoCancel);
      this.#ongoing = Boolean(o.ongoing);
      this.#onlyAlertOnce = Boolean(o.onlyAlertOnce);
      this.#showWhen = Boolean(o.showWhen);
      if (o.when == null) {
        this.#when = null;
      } else {
        const n = Number(o.when);
        if (!Number.isFinite(n)) throw new TypeError(what + ': options.when must be a finite number, got ' + describeValue(o.when));
        this.#when = n;
      }
      this.#category = toTextOrNull(o.category);
      if (o.color == null) {
        this.#color = null;
      } else {
        colorArgument(what + ': options.color', o.color);
        this.#color = toText(o.color);
      }
      this.#number = o.number === undefined ? 0 : integer(o.number, what + ': options.number', INT_MIN, INT_MAX);
      this.#visibility = o.visibility === undefined
        ? 'private'
        : enumArgument('notificationVisibility', o.visibility, what + ': options.visibility');
      if (o.publicVersion == null) {
        this.#publicVersion = null;
      } else if (!(o.publicVersion instanceof ANotification)) {
        throw new TypeError(what + ': options.publicVersion must be an ANotification, got ' + describeValue(o.publicVersion));
      } else {
        this.#publicVersion = o.publicVersion;
      }
      this.#timeoutAfter = o.timeoutAfter == null
        ? null
        : integer(o.timeoutAfter, what + ': options.timeoutAfter', 1, Number.MAX_SAFE_INTEGER);
      if (o.progress == null) {
        this.#progress = null;
      } else {
        const p = o.progress;
        if (!isObject(p)) throw new TypeError(what + ': options.progress must be an object, got ' + describeValue(p));
        const max = integer(p.max, what + ': options.progress.max', 0, INT_MAX);
        const progress = p.progress === undefined ? 0 : integer(p.progress, what + ': options.progress.progress', 0, max);
        this.#progress = Object.freeze({ max, progress, indeterminate: Boolean(p.indeterminate) });
      }
      this.#style = styleOf(o.style, what + ': options.style');
      const actions = o.actions === undefined ? [] : o.actions;
      if (!isObject(actions) || typeof actions[Symbol.iterator] !== 'function') {
        throw new TypeError(what + ': options.actions must be an array, got ' + describeValue(actions));
      }
      const list = Array.from(actions, (a) => {
        if (!isObject(a)) throw new TypeError(what + ': an action must be an object, got ' + describeValue(a));
        return Object.freeze({
          id: requiredText(a.id, what + ': action.id'),
          title: requiredText(a.title, what + ': action.title'),
        });
      });
      if (list.length > 3) throw new RangeError(what + ': at most 3 actions, got ' + list.length);
      this.#actions = Object.freeze(list);
      if (o.data == null) {
        this.#data = null;
      } else {
        checkPlainData(o.data, 'data', { verb: 'attached to a notification' });
        this.#data = JSON.stringify(o.data);
      }
      Object.freeze(this);
    }

    get channelId() { return this.#channelId; }
    get contentTitle() { return this.#contentTitle; }
    get contentText() { return this.#contentText; }
    get subText() { return this.#subText; }
    // The status bar icon; only its alpha is used. null: the App's icon
    get smallIcon() { return this.#smallIcon; }
    get largeIcon() { return this.#largeIcon; }
    get autoCancel() { return this.#autoCancel; }
    get ongoing() { return this.#ongoing; }
    get onlyAlertOnce() { return this.#onlyAlertOnce; }
    // Milliseconds since 1970; null: when it is posted. The system also sorts by it
    get when() { return this.#when; }
    // Whether the notification shows its time (when)
    get showWhen() { return this.#showWhen; }
    get category() { return this.#category; }
    get color() { return this.#color; }
    get number() { return this.#number; }
    get visibility() { return this.#visibility; }
    get publicVersion() { return this.#publicVersion; }
    // Milliseconds after which it cancels itself
    get timeoutAfter() { return this.#timeoutAfter; }
    get progress() { return this.#progress; }
    get style() { return this.#style; }
    get actions() { return this.#actions; }
    // A fresh copy on every read
    get data() { return this.#data === null ? null : JSON.parse(this.#data); }

    static {
      // Bitmaps go after the first `offset` arguments; the map holds their position
      notificationPayload = (n, bitmaps, offset) => {
        const ref = (bitmap) => {
          if (bitmap === null) return null;
          bitmaps.push(bitmap);
          return { '@bitmap': offset + bitmaps.length - 1 };
        };
        let style = null;
        if (n.#style !== null) {
          style = { ...n.#style };
          if (style.type === 'bigPicture') style.bigPicture = ref(style.bigPicture);
          if (style.type === 'inbox') style.lines = style.lines.slice();
        }
        return {
          channelId: n.#channelId,
          contentTitle: n.#contentTitle,
          contentText: n.#contentText,
          subText: n.#subText,
          smallIcon: ref(n.#smallIcon),
          largeIcon: ref(n.#largeIcon),
          autoCancel: n.#autoCancel,
          ongoing: n.#ongoing,
          onlyAlertOnce: n.#onlyAlertOnce,
          showWhen: n.#showWhen,
          when: n.#when,
          category: n.#category,
          color: n.#color === null ? null : colorArgument('color', n.#color),
          number: n.#number,
          visibility: n.#visibility,
          publicVersion: n.#publicVersion === null ? null : notificationPayload(n.#publicVersion, bitmaps, offset),
          timeoutAfter: n.#timeoutAfter,
          progress: n.#progress === null ? null : { ...n.#progress },
          style,
          actions: n.#actions.map((a) => ({ ...a })),
          data: n.#data,
        };
      };
    }
  }
  define(globalThis, 'ANotification', ANotification);

  // ---- Events ----

  const NotificationEvent = defineEventClass('NotificationEvent', Event, {
    id: ['integer', undefined],
    tag: ['string?', null],
    action: ['string', ''],
    data: ['any', null],
    activity: ['Activity?', null],
  }, {
    check(o, ctorName) {
      if (o.id === undefined) throw new TypeError("Failed to construct '" + ctorName + "': init.id is required");
    },
  });

  defineEventClass('ChannelBlockChangeEvent', Event, {
    channelId: ['string', undefined],
    isBlocked: ['boolean', false],
  }, {
    check(o, ctorName) {
      if (o.channelId === undefined) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.channelId is required");
      }
    },
  });

  // The internal notice native sends on an activity: not on the global object
  class NotificationNotice extends Event {
    constructor(type, init) {
      super(type, init);
      this.id = init.id;
      this.tag = init.tag;
      this.action = init.action;
      this.data = init.data;
    }
  }
  eventClasses.set('@NotificationNotice', NotificationNotice);

  // ---- NotificationManager ----

  const POST = 'android.permission.POST_NOTIFICATIONS';
  const needsPost = hasSdk(33);
  let declared = null;
  function requirePostDeclared(what) {
    if (!needsPost) return;
    if (declared === null) declared = nativeGet(application, '@requestedPermissions').includes(POST);
    if (!declared) {
      throw new TypeError(what + ': ' + JSON.stringify(POST) + " is not declared in the App's manifest; " +
                          'add it to "permissions" in nacre.config.json');
    }
  }

  function tagOption(options, what) {
    const o = options == null ? {} : options;
    if (!isObject(o)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
    return toTextOrNull(o.tag);
  }

  class NotificationManager extends EventTarget {
    constructor() {
      super();
      nativeOnly(new.target);
    }

    // Whether the user lets this App show notifications. Asks the system on every read
    get areNotificationsEnabled() {
      return nativeGet(this, 'areNotificationsEnabled');
    }

    createNotificationChannel(channel) {
      const what = failed('createNotificationChannel', 'NotificationManager');
      requireArguments(arguments.length, 1, 'createNotificationChannel', 'NotificationManager');
      if (!(channel instanceof NotificationChannel)) {
        throw new TypeError(what + ': expected a NotificationChannel, got ' + describeValue(channel));
      }
      nativeCall(this, 'createNotificationChannel', [channelPayload(channel)]);
    }

    // The channel as the system has it now (the user may have changed it), or null
    getNotificationChannel(id) {
      requireArguments(arguments.length, 1, 'getNotificationChannel', 'NotificationManager');
      const raw = nativeCall(this, 'getNotificationChannel', [toText(id)]);
      return raw === null ? null : channelOf(raw);
    }

    get notificationChannels() {
      return Object.freeze(nativeGet(this, 'notificationChannels').map(channelOf));
    }

    deleteNotificationChannel(id) {
      requireArguments(arguments.length, 1, 'deleteNotificationChannel', 'NotificationManager');
      nativeCall(this, 'deleteNotificationChannel', [toText(id)]);
    }

    // Shows the notification, replacing the one with the same id and tag
    notify(id, notification, options) {
      const what = failed('notify', 'NotificationManager');
      requireArguments(arguments.length, 2, 'notify', 'NotificationManager');
      const n = integer(id, what + ': id', INT_MIN, INT_MAX);
      if (!(notification instanceof ANotification)) {
        throw new TypeError(what + ': expected an ANotification, got ' + describeValue(notification));
      }
      const tag = tagOption(options, what);
      requirePostDeclared(what);
      const bitmaps = [];
      const payload = notificationPayload(notification, bitmaps, 3);
      settled(nativeCall(this, 'notify', [n, tag, payload, ...bitmaps]));
    }

    cancel(id, options) {
      const what = failed('cancel', 'NotificationManager');
      requireArguments(arguments.length, 1, 'cancel', 'NotificationManager');
      nativeCall(this, 'cancel', [integer(id, what + ': id', INT_MIN, INT_MAX), tagOption(options, what)]);
    }

    cancelAll() {
      nativeCall(this, 'cancelAll', []);
    }

    // The App's notifications showing now: { id, tag, channelId, postTime, data }
    get activeNotifications() {
      return Object.freeze(nativeGet(this, 'activeNotifications').map((n) => Object.freeze(n)));
    }

    [kSubscribe](type, on) {
      if (type === 'notificationsenabledchange' || type === 'channelblockchange') subscribeNative(this, type, on);
    }
  }
  defineNativeClass('NotificationManager', NotificationManager);

  let manager = null;
  Object.defineProperty(Application.prototype, 'notificationManager', {
    get() {
      if (manager === null) manager = nativeCallObject(application, 'notificationManager', []);
      return manager;
    },
    enumerable: true,
    configurable: true,
  });

  // ---- notificationclick and notificationclose on application ----

  // While someone listens for notificationclick, every activity (existing and future) forwards its
  // @notificationclick
  let watchingClicks = false;
  const forwardClick = (e) => {
    dispatchEventOn(application, new NotificationEvent('notificationclick', {
      id: e.id, tag: e.tag, action: e.action, data: e.data, activity: e.target,
    }));
  };
  function watchClicks(activity, on) {
    if (!(activity instanceof Activity)) return;
    if (on) addEventListenerOn(activity, '@notificationclick', forwardClick);
    else removeEventListenerOn(activity, '@notificationclick', forwardClick);
  }
  addEventListenerOn(application, 'activitycreate', (e) => {
    if (watchingClicks) watchClicks(e.activity, true);
  });

  const baseAppSubscribe = Application.prototype[kSubscribe];
  Application.prototype[kSubscribe] = function (type, on) {
    if (type === 'notificationclick') {
      watchingClicks = on;
      for (const activity of this.activities) watchClicks(activity, on);
    } else if (type === 'notificationclose') {
      subscribeNative(this, type, on);
    } else if (typeof baseAppSubscribe === 'function') {
      baseAppSubscribe.call(this, type, on);
    }
  };
})
