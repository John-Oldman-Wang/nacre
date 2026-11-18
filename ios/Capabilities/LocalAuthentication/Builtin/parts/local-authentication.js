// The JS half of LAContext: Face ID / Touch ID authentication.
//
// This is the capability package's own part: it isn't in the core but ships with
// NacreLocalAuthentication.framework (Builtin/parts/). The runtime calls it once with the same
// ctx after all of the core parts have run.
// When the project hasn't installed @nacrejs/local-authentication this file doesn't exist, and
// there is no global LAContext.
(function (ctx) {
  'use strict';

  const {
    constructNative,
    defineNativeClass,
    has,
    nativeCall,
    nativeCallAsync,
    nativeGet,
    nativeSet,
    requireNative,
    toBoolean,
    toNumber,
    toText,
    toTextOrNull,
  } = ctx;

  // One LAContext per authentication: settings such as button titles live on it, and after it is
  // invalidated it can't be used again. So it is an ordinary object you can new, not a singleton
  defineNativeClass('LAContext', class LAContext extends NSObject {
    constructor() {
      super();
      constructNative(this, new.target, 'LAContext', []);
    }

    // Which biometric authentication the device supports: 'none' / 'touchID' / 'faceID' / 'opticID'
    get biometryType() { requireNative(this, 'biometryType'); return nativeGet(this, 'biometryType'); }

    // Title of the fallback button that appears after one failed authentication. null uses the
    // system default; an empty string hides the button
    get localizedFallbackTitle() {
      requireNative(this, 'localizedFallbackTitle');
      return nativeGet(this, 'localizedFallbackTitle');
    }
    set localizedFallbackTitle(value) {
      requireNative(this, 'localizedFallbackTitle');
      nativeSet(this, 'localizedFallbackTitle', toTextOrNull(value));
    }
    // Title of the cancel button. null uses the system default
    get localizedCancelTitle() {
      requireNative(this, 'localizedCancelTitle');
      return nativeGet(this, 'localizedCancelTitle');
    }
    set localizedCancelTitle(value) {
      requireNative(this, 'localizedCancelTitle');
      nativeSet(this, 'localizedCancelTitle', toTextOrNull(value));
    }
    // If the screen was unlocked with biometrics within this many seconds, authentication passes
    // without asking again. In seconds, default 0
    get touchIDAuthenticationAllowableReuseDuration() {
      requireNative(this, 'touchIDAuthenticationAllowableReuseDuration');
      return nativeGet(this, 'touchIDAuthenticationAllowableReuseDuration');
    }
    set touchIDAuthenticationAllowableReuseDuration(value) {
      requireNative(this, 'touchIDAuthenticationAllowableReuseDuration');
      nativeSet(this, 'touchIDAuthenticationAllowableReuseDuration',
                toNumber(value, 'touchIDAuthenticationAllowableReuseDuration'));
    }
    // true: when UI would be needed, don't show it; authentication fails with NotInteractiveError
    // instead
    get interactionNotAllowed() {
      requireNative(this, 'interactionNotAllowed');
      return nativeGet(this, 'interactionNotAllowed');
    }
    set interactionNotAllowed(value) {
      requireNative(this, 'interactionNotAllowed');
      nativeSet(this, 'interactionNotAllowed', toBoolean(value));
    }

    // The return-value half of canEvaluatePolicy:error:. Synchronous, shows no UI. A wrong policy is
    // thrown by native code (the valid values are in its table)
    canEvaluatePolicy(policy) {
      return nativeCall(this, 'canEvaluatePolicy:', [policy]);
    }

    // The out-parameter half of canEvaluatePolicy:error:: why authentication isn't possible. null
    // when it is possible; otherwise **returns** (doesn't throw) an Error, with the same name / code /
    // domain / message as the one evaluatePolicy() rejects with. "Not possible" is a normal answer,
    // not a failure
    canEvaluatePolicyError(policy) {
      const fields = nativeCall(this, 'canEvaluatePolicyError:', [policy]);
      if (fields == null) return null;
      const error = new Error(fields.message);
      error.name = fields.name;
      error.code = fields.code;
      error.domain = fields.domain;
      return error;
    }

    // evaluatePolicy:localizedReason:reply:. reply is a block, so this is a Promise: resolves true
    // when passed, rejects when not (err.name says which way).
    //
    // Bad arguments always **throw TypeError synchronously**, consistent with other methods. Only
    // native code knows the policy names, so cross the bridge once to validate it, then take the
    // async channel
    evaluatePolicy(policy, options) {
      nativeCall(this, 'nacre:checkPolicy:', [policy]);
      const o = options == null ? {} : options;
      if (!has(o, 'localizedReason')) {
        throw new TypeError('evaluatePolicy needs options.localizedReason');
      }
      const reason = toText(o.localizedReason);
      // The system throws NSInvalidArgumentException for an empty string; stop it here
      if (reason === '') {
        throw new TypeError('evaluatePolicy: localizedReason must not be empty');
      }
      return nativeCallAsync(this, 'evaluatePolicy:localizedReason:', [policy, reason]);
    }

    // Invalidate: an authentication in progress ends with AppCancelError, and this object can't be
    // used to authenticate again
    invalidate() {
      nativeCall(this, 'invalidate', []);
    }
  });
})
