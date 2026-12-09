// Biometric authentication: application.biometricManager (BiometricManager) and BiometricPrompt.
// The native side is BiometricDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. application.biometricManager is added to the existing Application
// (21-application.js) without changing that file.
//
// - BiometricManager is one per process and cannot be constructed with new. Authenticators are an
//   array of names (any iterable object; a string does not count), checked on the spot: empty is a
//   RangeError, an unknown name a TypeError listing the names. getStrings exists from Android 12,
//   getLastAuthenticationTime from Android 15; on older systems they are missing. There are no
//   events: Java says nothing when the user enrolls or removes a fingerprint.
// - BiometricPrompt is a JS class that keeps its options; nothing native exists until authenticate,
//   because Java's builder needs the activity the dialog is shown over. Every member is read-only and
//   reads back what was written.
// - Everything that talks to the system first checks that the App's manifest declares
//   android.permission.USE_BIOMETRIC (Java throws SecurityException otherwise): a TypeError telling
//   where to add it, same as requestPermissions.
// - authenticate resolves to a frozen { authenticationType } and rejects with a DOMException whose
//   cause is an Error named 'BiometricPromptError' carrying the code (Java's error code without the
//   BIOMETRIC_ERROR_ prefix, or 'negativeButton') and the system's message. An aborted signal
//   rejects with signal.reason and closes the dialog. While the dialog is up, authenticationfailed
//   (one try not recognized) and authenticationhelp (BiometricHelpEvent) are dispatched on the
//   prompt on the next turn: native sends them on the manager as @biometric with the token of the
//   authentication, and they are forwarded here.
(function (ctx) {
  'use strict';

  const {
    Activity,
    Application,
    Event,
    addEventListenerOn,
    application,
    define,
    defineEventClass,
    defineNativeClass,
    describeValue,
    dispatchEventOn,
    enumArgument,
    eventClasses,
    isDestroyed,
    kSubscribe,
    nativeCall,
    nativeCallAsync,
    nativeCallObject,
    nativeClassCallValue,
    nativeGet,
    nativeOnly,
    removeEventListenerOn,
    requireInstance,
    toText,
    toTextOrNull,
  } = ctx;

  const hasSdk = (level) => nativeClassCallValue('@build', 'hasSdk', [level]) === true;
  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const failed = (method, on) => "Failed to execute '" + method + "' on '" + on + "'";

  function requireArgument(count, method, on) {
    if (count < 1) throw new TypeError(failed(method, on) + ': 1 argument required, but only 0 present.');
  }

  // The App's manifest must declare USE_BIOMETRIC. Read once: it does not change while the App runs
  const PERMISSION = 'android.permission.USE_BIOMETRIC';
  let declared = null;
  function requireDeclared(what) {
    if (declared === null) declared = nativeGet(application, '@requestedPermissions').includes(PERMISSION);
    if (!declared) {
      throw new TypeError(what + ': ' + JSON.stringify(PERMISSION) + " is not declared in the App's manifest; " +
                          'add it to "permissions" in nacre.config.json');
    }
  }

  // A sequence of authenticator names, duplicates once
  function authenticatorNames(v, what) {
    if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': expected an array of authenticator names, got ' + describeValue(v));
    }
    const names = [];
    for (const n of v) {
      const name = enumArgument('biometricAuthenticator', n, what);
      if (!names.includes(name)) names.push(name);
    }
    if (names.length === 0) throw new RangeError(what + ': at least one authenticator name is required');
    return names;
  }

  // ---- BiometricManager ----

  class BiometricManager extends EventTarget {
    constructor() {
      super();
      nativeOnly(new.target);
    }

    // Whether these authenticators can be used now: 'success' or the reason they cannot
    canAuthenticate(authenticators) {
      const what = failed('canAuthenticate', 'BiometricManager');
      requireArgument(arguments.length, 'canAuthenticate', 'BiometricManager');
      const names = authenticatorNames(authenticators, what + ': authenticators');
      requireDeclared(what);
      return nativeCall(this, 'canAuthenticate', [names]);
    }

    // Native sends no events of its own on the manager; @biometric needs no subscription
    [kSubscribe](type, on) {}
  }
  defineNativeClass('BiometricManager', BiometricManager);

  if (hasSdk(31)) {
    // What the system calls these authenticators, for a button or a settings entry of the App's own:
    // { buttonLabel, promptMessage, settingName }, each a string or null
    define(BiometricManager.prototype, 'getStrings', function getStrings(authenticators) {
      const what = failed('getStrings', 'BiometricManager');
      requireArgument(arguments.length, 'getStrings', 'BiometricManager');
      const names = authenticatorNames(authenticators, what + ': authenticators');
      requireDeclared(what);
      return Object.freeze(nativeCall(this, 'getStrings', [names]));
    });
  }

  if (hasSdk(35)) {
    // When the user last authenticated with these, on the performance.now() clock (milliseconds; can
    // be negative, before the runtime started), or null. Only 'biometricStrong' and
    // 'deviceCredential' are accepted
    define(BiometricManager.prototype, 'getLastAuthenticationTime', function getLastAuthenticationTime(authenticators) {
      const what = failed('getLastAuthenticationTime', 'BiometricManager');
      requireArgument(arguments.length, 'getLastAuthenticationTime', 'BiometricManager');
      const names = authenticatorNames(authenticators, what + ': authenticators');
      for (const name of names) {
        if (name !== 'biometricStrong' && name !== 'deviceCredential') {
          throw new TypeError(what + ": only 'biometricStrong' and 'deviceCredential' are accepted, got " +
                              JSON.stringify(name));
        }
      }
      requireDeclared(what);
      // Native gives how long ago it was
      const ago = nativeCall(this, 'getLastAuthenticationTime', [names]);
      return ago === null ? null : globalThis.performance.now() - ago;
    });
  }

  // ---- The events of an authentication ----

  // One hint while the sensor reads: what the system says to do (lift and press again, clean the
  // sensor...)
  const BiometricHelpEvent = defineEventClass('BiometricHelpEvent', Event, {
    helpCode: [(v, what) => enumArgument('biometricHelpCode', v, what), undefined],
    helpString: ['string', ''],
  }, {
    check(o, ctorName) {
      if (o.helpCode === undefined) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.helpCode is required");
      }
    },
  });

  // The internal notice native sends on the manager: not on the global object
  class BiometricNotice extends Event {
    constructor(type, init) {
      super(type, init);
      this.token = init.token;
      this.kind = init.kind;
      this.helpCode = init.helpCode;
      this.helpString = init.helpString;
    }
  }
  eventClasses.set('@BiometricNotice', BiometricNotice);

  // Prompts showing a dialog, by token
  const showing = new Map();
  let lastToken = 0;

  function forwardNotice(e) {
    const prompt = showing.get(e.token);
    if (prompt === undefined) return;
    if (e.kind === 'failed') {
      dispatchEventOn(prompt, new Event('authenticationfailed'));
    } else {
      dispatchEventOn(prompt, new BiometricHelpEvent('authenticationhelp',
                                                     { helpCode: e.helpCode, helpString: e.helpString }));
    }
  }

  // One per process, requested from native on first use
  let manager = null;
  function getManager() {
    if (manager === null) {
      manager = nativeCallObject(application, 'biometricManager', []);
      addEventListenerOn(manager, '@biometric', forwardNotice);
    }
    return manager;
  }
  Object.defineProperty(Application.prototype, 'biometricManager', {
    get() { return getManager(); },
    enumerable: true,
    configurable: true,
  });

  // A rejection native settled: { name, code, message }
  function authenticationError(e) {
    const error = new ctx.DOMException(failed('authenticate', 'BiometricPrompt') + ': ' + (e.message || e.code), e.name);
    const cause = new Error(e.message);
    define(cause, 'name', 'BiometricPromptError');
    define(cause, 'code', e.code);
    define(error, 'cause', cause);
    return error;
  }

  // ---- BiometricPrompt ----

  class BiometricPrompt extends EventTarget {
    #title;
    #subtitle;
    #description;
    #negativeButtonText;
    #allowedAuthenticators;
    #isConfirmationRequired;
    #busy = false;

    constructor(options) {
      super();
      const what = "Failed to construct 'BiometricPrompt'";
      if (arguments.length < 1) throw new TypeError(what + ': 1 argument required, but only 0 present.');
      const o = options == null ? {} : options;
      if (!isObject(o)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));

      if (o.title === undefined) throw new TypeError(what + ': options.title is required');
      const title = toText(o.title);
      if (title === '') throw new TypeError(what + ': options.title is empty');
      const allowed = o.allowedAuthenticators === undefined
        ? ['biometricWeak']
        : authenticatorNames(o.allowedAuthenticators, what + ': options.allowedAuthenticators');
      const negative = toTextOrNull(o.negativeButtonText);
      // Java: the device credential screen has its own way out, so the two cannot be combined; without
      // it, the dialog needs a non-empty negative button
      if (allowed.includes('deviceCredential')) {
        if (negative !== null) {
          throw new TypeError(what + ": options.negativeButtonText cannot be set when 'deviceCredential' is allowed");
        }
      } else if (negative === null || negative === '') {
        throw new TypeError(what + ": options.negativeButtonText is required unless 'deviceCredential' is allowed");
      }

      this.#title = title;
      this.#subtitle = toTextOrNull(o.subtitle);
      this.#description = toTextOrNull(o.description);
      this.#negativeButtonText = negative;
      this.#allowedAuthenticators = Object.freeze(allowed);
      this.#isConfirmationRequired = o.isConfirmationRequired === undefined ? true : Boolean(o.isConfirmationRequired);
    }

    get title() { return this.#title; }
    get subtitle() { return this.#subtitle; }
    get description() { return this.#description; }
    // The button that closes the dialog; null when 'deviceCredential' is allowed
    get negativeButtonText() { return this.#negativeButtonText; }
    get allowedAuthenticators() { return this.#allowedAuthenticators; }
    // Whether a passive method (the face) needs one more tap to confirm after it succeeds
    get isConfirmationRequired() { return this.#isConfirmationRequired; }

    // Shows the system's dialog over this activity
    authenticate(activity, options) {
      const what = failed('authenticate', 'BiometricPrompt');
      requireArgument(arguments.length, 'authenticate', 'BiometricPrompt');
      requireInstance(activity, Activity, what);
      const o = options == null ? {} : options;
      if (!isObject(o)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
      const signal = o.signal;
      if (signal !== undefined && !(signal instanceof globalThis.AbortSignal)) {
        throw new TypeError(what + ': options.signal must be an AbortSignal, got ' + describeValue(signal));
      }
      requireDeclared(what);
      if (isDestroyed(activity)) {
        throw new ctx.DOMException(what + ': the activity has been destroyed', 'InvalidStateError');
      }
      if (this.#busy) {
        throw new ctx.DOMException(what + ': this prompt is already showing its dialog', 'InvalidStateError');
      }
      if (signal !== undefined && signal.aborted) return Promise.reject(signal.reason);

      const target = getManager();
      const token = ++lastToken;
      const answer = nativeCallAsync(target, 'authenticate', [activity, {
        title: this.#title,
        subtitle: this.#subtitle,
        description: this.#description,
        negativeButtonText: this.#negativeButtonText,
        allowedAuthenticators: this.#allowedAuthenticators.slice(),
        isConfirmationRequired: this.#isConfirmationRequired,
      }, token]);
      this.#busy = true;
      showing.set(token, this);

      return new Promise((resolve, reject) => {
        let settled = false;
        const finish = () => {
          settled = true;
          this.#busy = false;
          showing.delete(token);
          if (signal !== undefined) removeEventListenerOn(signal, 'abort', onAbort);
        };
        const onAbort = () => {
          if (settled) return;
          finish();
          nativeCall(target, 'cancelAuthentication', [token]);
          reject(signal.reason);
        };
        if (signal !== undefined) addEventListenerOn(signal, 'abort', onAbort, { once: true });
        answer.then((result) => {
          if (settled) return;
          finish();
          if (result !== null && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, '@error')) {
            reject(authenticationError(result['@error']));
          } else {
            resolve(Object.freeze({ authenticationType: result.authenticationType }));
          }
        }, (err) => {
          if (settled) return;
          finish();
          reject(err);
        });
      });
    }
  }
  define(globalThis, 'BiometricPrompt', BiometricPrompt);
})
