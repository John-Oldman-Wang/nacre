// The JS half of notifications: UNUserNotificationCenter and the set of values around it.
//
// This is **the capability package's own part**: it isn't in the core but ships with
// NacreUserNotifications.framework (Builtin/parts/). It is written like the core parts, with the
// whole file one function expression, and the runtime calls it once with the same ctx after all of
// the core parts have run.
//
// Only the notification center is a wrapper of a native object. Content, triggers, requests,
// notifications, user responses and settings are values on the JS side: on the system side they
// are either immutable or copied as soon as they are handed to the system, so what crosses the
// bridge is a JSON copy (see NacreUserNotifications.mm).
(function (ctx) {
  'use strict';

  const {
    define,
    defineNativeClass,
    describeValue,
    eventFieldConverters,
    has,
    kSubscribe,
    nativeCall,
    nativeCallAsync,
    nativeClassCall,
    nativeGet,
    nativeOnly,
    nativeSet,
    requireNative,
    subscribeNative,
    toBoolean,
    toInteger,
    toNumber,
    toText,
  } = ctx;

  // A token only this file can get: value constructors check for it, so nothing outside can new
  // them
  const kInternal = Symbol('UserNotifications');
  // Values genuinely created by this file. instanceof can be fooled
  // (Object.create(X.prototype)); this can't
  const genuine = new WeakSet();

  function illegal(name, how) {
    return new TypeError('Illegal constructor: ' + name + ' ' + how);
  }
  // Following the rule for existing structs: fields read-only, writing throws
  function readOnlyField(target, name, read) {
    Object.defineProperty(target, name, {
      enumerable: true,
      get: read,
      set() { throw new TypeError(name + ' is read-only'); },
    });
  }
  // No fields can be added after creation, and it is recorded as "genuine"
  function seal(value) {
    genuine.add(value);
    return Object.preventExtensions(value);
  }
  function deepFreeze(value) {
    if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      for (const key of Object.keys(value)) deepFreeze(value[key]);
    }
    return value;
  }

  // ---------- Sounds ----------
  //
  // Only the default one for now. When a notification from the system carries another sound (a
  // remote push specified a sound file), it reads as a different UNNotificationSound: you can tell
  // "there is a sound and it isn't the default", but not which file (the system doesn't expose that
  // name)
  let defaultSound = null;
  const UNNotificationSound = define(globalThis, 'UNNotificationSound',
    class UNNotificationSound {
      constructor(token) {
        if (token !== kInternal) {
          throw illegal('UNNotificationSound', 'cannot be constructed; use ' +
                        'UNNotificationSound.defaultSound');
        }
        Object.freeze(this);
      }
      // In the header it is a class property (@property(class, readonly)), hence a getter
      static get defaultSound() { return defaultSound; }
      static set defaultSound(value) {
        throw new TypeError('defaultSound is read-only');
      }
      toString() {
        return this === defaultSound ? 'UNNotificationSound(default)' : 'UNNotificationSound';
      }
    });
  defaultSound = new UNNotificationSound(kInternal);

  // ---------- Content ----------
  const CONTENT_FIELDS = ['title', 'subtitle', 'body', 'badge', 'sound', 'threadIdentifier',
                          'userInfo'];
  const EMPTY_INFO = Object.freeze({});

  // userInfo: stores a copy. Values are limited to the kinds the system can store (strings, finite
  // numbers, booleans, arrays, plain objects); anything else throws on the spot, naming which one.
  // null is not accepted either: the system requires property-list types here, and property lists
  // have no "empty"
  function copyInfo(value, path, seen) {
    if (typeof value === 'string' || typeof value === 'boolean') return value;
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) {
        throw new TypeError(path + ' must be a finite number, got ' + describeValue(value));
      }
      return value;
    }
    if (value !== null && typeof value === 'object') {
      if (seen.includes(value)) {
        throw new TypeError(path + ' refers back to an object that contains it; userInfo ' +
                            'cannot contain cycles');
      }
      seen.push(value);
      let out;
      if (Array.isArray(value)) {
        out = value.map((item, i) => copyInfo(item, path + '[' + i + ']', seen));
      } else {
        const proto = Object.getPrototypeOf(value);
        if (proto !== Object.prototype && proto !== null) {
          throw new TypeError(path + ' must be a string, number, boolean, array or plain ' +
                              'object, got ' + describeValue(value));
        }
        out = {};
        for (const key of Object.keys(value)) {
          // Following the options rule: a member whose value is undefined counts as absent
          if (value[key] === undefined) continue;
          out[key] = copyInfo(value[key], path + '.' + key, seen);
        }
      }
      seen.pop();
      return Object.freeze(out);
    }
    throw new TypeError(path + ' must be a string, number, boolean, array or plain object, ' +
                        'got ' + describeValue(value));
  }

  const convertContent = {
    title: toText,
    subtitle: toText,
    body: toText,
    threadIdentifier: toText,
    // An integer, or null (leave the badge alone). Negative numbers mean nothing and aren't accepted
    badge(value) {
      if (value == null) return null;
      const n = toInteger(value, 'badge');
      if (n < 0) throw new TypeError('badge must not be negative, got ' + describeValue(value));
      return n;
    },
    sound(value) {
      if (value == null) return null;
      if (value !== defaultSound) {
        throw new TypeError('sound must be UNNotificationSound.defaultSound or null, got ' +
                            (genuine.has(value) || value instanceof UNNotificationSound
                              ? 'a sound that came from a delivered notification'
                              : describeValue(value)));
      }
      return value;
    },
    userInfo(value) {
      if (value == null) return EMPTY_INFO;
      if (typeof value !== 'object' || Array.isArray(value)) {
        throw new TypeError('userInfo must be a plain object, got ' + describeValue(value));
      }
      return copyInfo(value, 'userInfo', []);
    },
  };

  // The read-only class: content read from requests and delivered notifications.
  // The mutable subclass shares this constructor; the only difference is whether fields can be
  // written
  const UNNotificationContent = define(globalThis, 'UNNotificationContent',
    class UNNotificationContent {
      constructor(token, state) {
        if (token !== kInternal) {
          throw illegal('UNNotificationContent', 'is read from a request or a notification; ' +
                        'write content with new UNMutableNotificationContent()');
        }
        const mutable = new.target !== UNNotificationContent;
        const fields = state || {
          title: '', subtitle: '', body: '', badge: null, sound: null, threadIdentifier: '',
          userInfo: EMPTY_INFO,
        };
        for (const name of CONTENT_FIELDS) {
          if (mutable) {
            Object.defineProperty(this, name, {
              enumerable: true,
              get: () => fields[name],
              set: (value) => { fields[name] = convertContent[name](value); },
            });
          } else {
            readOnlyField(this, name, () => fields[name]);
          }
        }
        seal(this);
      }
    });

  const UNMutableNotificationContent = define(globalThis, 'UNMutableNotificationContent',
    class UNMutableNotificationContent extends UNNotificationContent {
      constructor() {
        // Like native classes, it can't be subclassed: what a subclass adds can't cross the bridge, and
        // what comes back in a request is just a plain UNNotificationContent
        if (new.target !== UNMutableNotificationContent) {
          throw illegal((new.target && new.target.name) || 'this class',
                        'extends UNMutableNotificationContent, but subclassing native ' +
                        'classes is not supported yet');
        }
        super(kInternal, null);
      }
    });

  // A read-only copy of the content at this moment. Changing the original content after the request
  // is created doesn't change the request's (in ObjC, request.content is marked copy)
  function snapshot(content) {
    if (!(content instanceof UNMutableNotificationContent)) return content;
    const state = {};
    for (const name of CONTENT_FIELDS) state[name] = content[name];
    return new UNNotificationContent(kInternal, state);
  }

  // ---------- Triggers ----------
  const HOW_TO_TRIGGER = 'cannot be constructed with new; use ' +
    'UNTimeIntervalNotificationTrigger.triggerWithTimeInterval() or ' +
    'UNCalendarNotificationTrigger.triggerWithDateMatchingComponents()';

  // The parent class of the three kinds of trigger. A trigger of an unrecognized kind (location
  // triggers, not done in this package) reads as this class itself
  const UNNotificationTrigger = define(globalThis, 'UNNotificationTrigger',
    class UNNotificationTrigger {
      constructor(token, repeats) {
        if (token !== kInternal) {
          throw illegal((new.target && new.target.name) || 'UNNotificationTrigger',
                        HOW_TO_TRIGGER);
        }
        readOnlyField(this, 'repeats', () => repeats);
      }
    });

  // After a number of seconds
  const UNTimeIntervalNotificationTrigger = define(globalThis,
    'UNTimeIntervalNotificationTrigger',
    class UNTimeIntervalNotificationTrigger extends UNNotificationTrigger {
      constructor(token, timeInterval, repeats) {
        super(token, repeats);
        readOnlyField(this, 'timeInterval', () => timeInterval);
        seal(this);
      }
      // triggerWithTimeInterval:repeats:. repeats may be omitted, meaning no repeat
      static triggerWithTimeInterval(timeInterval, options) {
        const seconds = toNumber(timeInterval, 'timeInterval');
        const repeats = toBoolean((options == null ? {} : options).repeats);
        // These two are the system's requirements. The system throws an ObjC exception (measured on a
        // Mac); stop it here as a TypeError, reported on the line that creates the trigger
        if (seconds <= 0) {
          throw new TypeError('triggerWithTimeInterval: timeInterval must be greater than 0, ' +
                              'got ' + describeValue(timeInterval));
        }
        if (repeats && seconds < 60) {
          throw new TypeError('triggerWithTimeInterval: timeInterval must be at least 60 ' +
                              'seconds when repeats is true, got ' + describeValue(timeInterval));
        }
        return new UNTimeIntervalNotificationTrigger(kInternal, seconds, repeats);
      }
    });

  // Date components. Names are NSDateComponents' property names
  const DATE_COMPONENTS = ['era', 'year', 'month', 'day', 'hour', 'minute', 'second',
                           'nanosecond', 'weekday', 'weekdayOrdinal', 'quarter', 'weekOfMonth',
                           'weekOfYear', 'yearForWeekOfYear', 'dayOfYear'];
  // A plain object carrying only the components that were written. null and undefined both mean
  // "not written": on the system side "this component isn't specified" is a special number, and JS
  // gets "no such key"
  function dateComponentsArg(value) {
    const plain = value !== null && typeof value === 'object' && !Array.isArray(value) &&
                  (Object.getPrototypeOf(value) === Object.prototype ||
                   Object.getPrototypeOf(value) === null);
    if (!plain) {
      throw new TypeError('dateComponents must be a plain object such as { hour: 8, ' +
                          'minute: 30 }, got ' + describeValue(value));
    }
    for (const key of Object.keys(value)) {
      if (!DATE_COMPONENTS.includes(key)) {
        throw new TypeError('dateComponents has no component "' + key + '"; expected one of: ' +
                            DATE_COMPONENTS.join(' / '));
      }
    }
    const out = {};
    // Placed in a fixed order, so the order of keys read doesn't depend on how they were written
    for (const key of DATE_COMPONENTS) {
      if (value[key] == null) continue;
      out[key] = toInteger(value[key], 'dateComponents.' + key);
    }
    return Object.freeze(out);
  }

  // Matches date components
  const UNCalendarNotificationTrigger = define(globalThis, 'UNCalendarNotificationTrigger',
    class UNCalendarNotificationTrigger extends UNNotificationTrigger {
      constructor(token, dateComponents, repeats) {
        super(token, repeats);
        readOnlyField(this, 'dateComponents', () => dateComponents);
        seal(this);
      }
      // triggerWithDateMatchingComponents:repeats:
      static triggerWithDateMatchingComponents(dateComponents, options) {
        const components = dateComponentsArg(dateComponents);
        const repeats = toBoolean((options == null ? {} : options).repeats);
        return new UNCalendarNotificationTrigger(kInternal, components, repeats);
      }
    });

  // Notifications from remote pushes carry this in their request. Only readable from notifications
  // the system gives
  const UNPushNotificationTrigger = define(globalThis, 'UNPushNotificationTrigger',
    class UNPushNotificationTrigger extends UNNotificationTrigger {
      constructor(token, repeats) {
        super(token, repeats);
        seal(this);
      }
    });

  // ---------- Requests ----------
  const UNNotificationRequest = define(globalThis, 'UNNotificationRequest',
    class UNNotificationRequest {
      constructor(token, identifier, content, trigger) {
        if (token !== kInternal) {
          throw illegal('UNNotificationRequest', 'cannot be constructed with new; use ' +
                        'UNNotificationRequest.requestWithIdentifier()');
        }
        readOnlyField(this, 'identifier', () => identifier);
        readOnlyField(this, 'content', () => content);
        readOnlyField(this, 'trigger', () => trigger);
        seal(this);
      }
      // requestWithIdentifier:content:trigger:
      static requestWithIdentifier(identifier, options) {
        const id = toText(identifier);
        const o = options == null ? {} : options;
        if (!has(o, 'content')) {
          throw new TypeError('requestWithIdentifier needs { content }');
        }
        const content = o.content;
        if (content === null || typeof content !== 'object' || !genuine.has(content) ||
            !(content instanceof UNNotificationContent)) {
          throw new TypeError('requestWithIdentifier: content must be a UNNotificationContent, ' +
                              'got ' + describeValue(content));
        }
        // Content read from a delivered notification can be reused, unless it carries a non-default
        // sound: that sound can't be created on this side
        if (content.sound !== null && content.sound !== defaultSound) {
          throw new TypeError('requestWithIdentifier: this content carries a sound that came ' +
                              'from a delivered notification and cannot be scheduled again');
        }
        let trigger = null;
        if (o.trigger != null) {
          trigger = o.trigger;
          const ok = typeof trigger === 'object' && genuine.has(trigger) &&
                     (trigger instanceof UNTimeIntervalNotificationTrigger ||
                      trigger instanceof UNCalendarNotificationTrigger);
          if (!ok) {
            throw new TypeError(
              'requestWithIdentifier: trigger must be a UNTimeIntervalNotificationTrigger, a ' +
              'UNCalendarNotificationTrigger or null, got ' +
              (trigger instanceof UNNotificationTrigger ? 'a trigger that cannot be scheduled'
                                                        : describeValue(trigger)));
          }
        }
        return new UNNotificationRequest(kInternal, id, snapshot(content), trigger);
      }
    });

  // ---------- Three values only the system can provide ----------
  const UNNotification = define(globalThis, 'UNNotification', class UNNotification {
    constructor(token, date, request) {
      if (token !== kInternal) {
        throw illegal('UNNotification', 'comes from the system (delivered notifications and ' +
                      'the notification events)');
      }
      // A new Date on every read: Date is mutable, and with a shared one, changing it would change the
      // notification
      readOnlyField(this, 'date', () => new Date(date));
      readOnlyField(this, 'request', () => request);
      seal(this);
    }
  });

  const UNNotificationResponse = define(globalThis, 'UNNotificationResponse',
    class UNNotificationResponse {
      constructor(token, actionIdentifier, notification) {
        if (token !== kInternal) {
          throw illegal('UNNotificationResponse', 'comes from the ' +
                        'notificationclick event');
        }
        readOnlyField(this, 'actionIdentifier', () => actionIdentifier);
        readOnlyField(this, 'notification', () => notification);
        seal(this);
      }
    });

  const SETTINGS_FIELDS = [
    'authorizationStatus', 'soundSetting', 'badgeSetting', 'alertSetting',
    'notificationCenterSetting', 'lockScreenSetting', 'carPlaySetting', 'criticalAlertSetting',
    'announcementSetting', 'timeSensitiveSetting', 'scheduledDeliverySetting',
    'directMessagesSetting', 'alertStyle', 'showPreviewsSetting',
    'providesAppNotificationSettings',
  ];
  const UNNotificationSettings = define(globalThis, 'UNNotificationSettings',
    class UNNotificationSettings {
      constructor(token, fields) {
        if (token !== kInternal) {
          throw illegal('UNNotificationSettings', 'comes from ' +
                        'UNUserNotificationCenter.getNotificationSettings()');
        }
        for (const name of SETTINGS_FIELDS) {
          const value = fields[name];
          readOnlyField(this, name, () => value);
        }
        seal(this);
      }
    });

  // ---------- Crossing the bridge: value <-> JSON ----------
  function requestToWire(request) {
    const content = request.content;
    const trigger = request.trigger;
    let wireTrigger = null;
    if (trigger instanceof UNTimeIntervalNotificationTrigger) {
      wireTrigger = { type: 'timeInterval', timeInterval: trigger.timeInterval,
                      repeats: trigger.repeats };
    } else if (trigger instanceof UNCalendarNotificationTrigger) {
      wireTrigger = { type: 'calendar', dateComponents: trigger.dateComponents,
                      repeats: trigger.repeats };
    }
    return {
      identifier: request.identifier,
      content: {
        title: content.title,
        subtitle: content.subtitle,
        body: content.body,
        badge: content.badge,
        sound: content.sound === null ? null : 'default',
        threadIdentifier: content.threadIdentifier,
        userInfo: content.userInfo,
      },
      trigger: wireTrigger,
    };
  }

  function contentFromWire(wire) {
    let sound = null;
    if (wire.sound === 'default') sound = defaultSound;
    else if (wire.sound != null) sound = new UNNotificationSound(kInternal);
    return new UNNotificationContent(kInternal, {
      title: wire.title,
      subtitle: wire.subtitle,
      body: wire.body,
      badge: wire.badge,
      sound,
      threadIdentifier: wire.threadIdentifier,
      // Kept as the system gave it (a remote push payload can contain null), just frozen
      userInfo: deepFreeze(wire.userInfo == null ? {} : wire.userInfo),
    });
  }
  function triggerFromWire(wire) {
    if (wire == null) return null;
    const repeats = wire.repeats === true;
    if (wire.type === 'timeInterval') {
      return new UNTimeIntervalNotificationTrigger(kInternal, wire.timeInterval, repeats);
    }
    if (wire.type === 'calendar') {
      const components = {};
      for (const key of DATE_COMPONENTS) {
        if (wire.dateComponents[key] != null) components[key] = wire.dateComponents[key];
      }
      return new UNCalendarNotificationTrigger(kInternal, Object.freeze(components), repeats);
    }
    if (wire.type === 'push') return new UNPushNotificationTrigger(kInternal, repeats);
    return seal(new UNNotificationTrigger(kInternal, repeats));
  }
  function requestFromWire(wire) {
    return new UNNotificationRequest(kInternal, wire.identifier, contentFromWire(wire.content),
                                     triggerFromWire(wire.trigger));
  }
  function notificationFromWire(wire) {
    return new UNNotification(kInternal, wire.date, requestFromWire(wire.request));
  }
  function responseFromWire(wire) {
    return new UNNotificationResponse(kInternal, wire.actionIdentifier,
                                      notificationFromWire(wire.notification));
  }

  // Event classes. Fields cross the bridge as plain objects and are turned into the types above here
  ctx.defineEventClass('UNNotificationPresentEvent', ctx.Event, { notification: ['UNNotification?', null] });
  ctx.defineEventClass('UNNotificationResponseEvent', ctx.Event,
                       { response: ['UNNotificationResponse?', null] });
  eventFieldConverters.set('UNNotificationPresentEvent', (fields) => ({
    notification: notificationFromWire(fields.notification),
  }));
  eventFieldConverters.set('UNNotificationResponseEvent', (fields) => ({
    response: responseFromWire(fields.response),
  }));

  // ---------- Arguments ----------
  // A list of names (bitmasks are string arrays on the JS side). Native code decides whether the
  // names are known; the table is on its side
  function nameList(value, what) {
    if (value == null || typeof value !== 'object' ||
        typeof value[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ' must be an array of names, got ' + describeValue(value));
    }
    return Array.from(value);
  }
  // A list of identifiers. Values inside are converted as strings
  function identifierList(value, what) {
    if (value == null || typeof value !== 'object' ||
        typeof value[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': identifiers must be an array of strings, got ' +
                          describeValue(value));
    }
    return Array.from(value, toText);
  }

  // ---------- UNUserNotificationCenter ----------
  //
  // There is only one for the whole app. The wrapper obtained the first time is kept here and
  // returned from then on:
  //   - Listeners are attached to the wrapper. If the wrapper were collected and recreated, the
  //     listeners would be gone, while notification events can come at any time (the user taps a
  //     notification from yesterday). Kept here, it stays alive.
  //   - It doesn't rely on the system giving the same pointer every time (ASIdentifierManager's
  //     sharedManager doesn't). The native side also recognizes only the first one it got.
  //   - Kept in a closure rather than on the class: when the method is detached and called on its
  //     own, this isn't the class
  let current = null;

  defineNativeClass('UNUserNotificationCenter', class UNUserNotificationCenter extends NSObject {
    constructor() { nativeOnly(new.target); }

    // The header has it as a class method (+currentNotificationCenter), not a class property, hence
    // the parentheses
    static currentNotificationCenter() {
      if (current === null) {
        current = nativeClassCall('UNUserNotificationCenter', 'currentNotificationCenter', []);
      }
      return current;
    }

    // Both event names are handed to native code to recognize: unknown ones throw rather than being
    // treated as JS-only events
    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    // ---- Authorization and settings ----
    // requestAuthorizationWithOptions:completionHandler:, with the callback replaced by a Promise.
    // Bad arguments throw synchronously: only native code knows the names, so cross the bridge once to
    // validate them, then take the async channel. This step doesn't reach the system and doesn't show
    // the prompt
    requestAuthorizationWithOptions(options) {
      requireNative(this, 'requestAuthorizationWithOptions');
      const names = nameList(options, 'requestAuthorizationWithOptions: options');
      nativeCall(this, 'nacre:checkAuthorizationOptions:', [names]);
      return nativeCallAsync(this, 'requestAuthorizationWithOptions:', [names]);
    }
    // getNotificationSettingsWithCompletionHandler:
    getNotificationSettings() {
      requireNative(this, 'getNotificationSettings');
      return nativeCallAsync(this, 'getNotificationSettings', [])
        .then((fields) => new UNNotificationSettings(kInternal, fields));
    }

    // ---- Sending ----
    // addNotificationRequest:withCompletionHandler:
    addNotificationRequest(request) {
      requireNative(this, 'addNotificationRequest');
      if (request === null || typeof request !== 'object' || !genuine.has(request) ||
          !(request instanceof UNNotificationRequest)) {
        throw new TypeError('addNotificationRequest: request must be a UNNotificationRequest, ' +
                            'got ' + describeValue(request));
      }
      return nativeCallAsync(this, 'addNotificationRequest:', [requestToWire(request)])
        .then(() => undefined);
    }

    // ---- Not yet delivered ----
    // getPendingNotificationRequestsWithCompletionHandler:
    getPendingNotificationRequests() {
      requireNative(this, 'getPendingNotificationRequests');
      return nativeCallAsync(this, 'getPendingNotificationRequests', [])
        .then((list) => list.map(requestFromWire));
    }
    removePendingNotificationRequestsWithIdentifiers(identifiers) {
      nativeCall(this, 'removePendingNotificationRequestsWithIdentifiers:',
                 [identifierList(identifiers, 'removePendingNotificationRequestsWithIdentifiers')]);
    }
    removeAllPendingNotificationRequests() {
      nativeCall(this, 'removeAllPendingNotificationRequests', []);
    }

    // ---- Already delivered ----
    // getDeliveredNotificationsWithCompletionHandler:
    getDeliveredNotifications() {
      requireNative(this, 'getDeliveredNotifications');
      return nativeCallAsync(this, 'getDeliveredNotifications', [])
        .then((list) => list.map(notificationFromWire));
    }
    removeDeliveredNotificationsWithIdentifiers(identifiers) {
      nativeCall(this, 'removeDeliveredNotificationsWithIdentifiers:',
                 [identifierList(identifiers, 'removeDeliveredNotificationsWithIdentifiers')]);
    }
    removeAllDeliveredNotifications() {
      nativeCall(this, 'removeAllDeliveredNotifications', []);
    }

    // ---- Badge ----
    // setBadgeCount:withCompletionHandler:
    setBadgeCount(count) {
      requireNative(this, 'setBadgeCount');
      const n = toInteger(count, 'setBadgeCount: count');
      if (n < 0) {
        throw new TypeError('setBadgeCount: count must not be negative, got ' +
                            describeValue(count));
      }
      return nativeCallAsync(this, 'setBadgeCount:', [n]).then(() => undefined);
    }

    // ---- How a notification is shown when it arrives while the app is in the foreground ----
    //
    // ObjC has no such property: when the notification arrives the system asks by calling the
    // delegate's willPresentNotification:withCompletionHandler:. JS events are dispatched on the next
    // turn and can't answer on the spot, so this becomes a value set in advance, and native code
    // answers with it when the system asks.
    // Empty by default: not shown
    get foregroundPresentationOptions() {
      requireNative(this, 'foregroundPresentationOptions');
      return nativeGet(this, 'foregroundPresentationOptions');
    }
    set foregroundPresentationOptions(value) {
      requireNative(this, 'foregroundPresentationOptions');
      nativeSet(this, 'foregroundPresentationOptions',
                nameList(value, 'foregroundPresentationOptions'));
    }
  });
})
