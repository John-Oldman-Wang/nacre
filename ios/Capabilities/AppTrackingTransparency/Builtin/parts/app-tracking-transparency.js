// The JS half of tracking authorization and the advertising identifier: ATTrackingManager,
// ASIdentifierManager.
//
// This is the capability package's own part: it isn't in the core but ships with
// NacreAppTrackingTransparency.framework (Builtin/parts/). The runtime calls it once with the
// same ctx after all of the core parts have run, so the names destructured below are the
// interface the core gives capability packages.
(function (ctx) {
  'use strict';

  const {
    defineNativeClass,
    finalCheck,
    nativeClassCall,
    nativeClassCallValue,
    nativeGet,
    nativeOnly,
    registerBlock,
    releaseBlock,
    requireNative,
  } = ctx;

  // ---------- ATTrackingManager ----------
  //
  // "Tracking" means linking user data this app collects with other companies' data, for
  // advertising or to hand to data brokers. Before doing that the user has to agree: the system
  // shows a prompt, and the app can ask only once.
  //
  // All members are class-level and there are no instances: the header marks both init and new
  // unavailable.
  defineNativeClass('ATTrackingManager', class ATTrackingManager extends NSObject {
    // nativeOnly isn't used: its error says "created by the runtime", and this class has no
    // instances at all
    constructor() {
      finalCheck(new.target);   // If it's subclassing, report the subclassing first
      throw new TypeError(
        'Illegal constructor: ATTrackingManager has no instances; use ' +
        'ATTrackingManager.trackingAuthorizationStatus and ' +
        'ATTrackingManager.requestTrackingAuthorization()');
    }

    // The current authorization status: 'notDetermined' | 'restricted' | 'denied' | 'authorized'.
    // Reading it doesn't show the prompt
    static get trackingAuthorizationStatus() {
      return nativeClassCallValue('ATTrackingManager', 'trackingAuthorizationStatus', []);
    }

    // Asks the user. The Promise resolves with the authorization status after the user answers.
    //
    // While the status is still 'notDetermined' the system shows the prompt; once decided it doesn't
    // show again and resolves with the current status right away. The ObjC name is
    // requestTrackingAuthorizationWithCompletionHandler:, with the callback replaced by a Promise.
    //
    // It doesn't throw synchronously: it has no arguments to get wrong, and the remaining failure
    // (the project lacks the usage description) is an environment problem, which comes out through
    // the Promise like other async APIs
    static requestTrackingAuthorization() {
      let settle;
      let fail;
      const answered = new Promise((resolve, reject) => { settle = resolve; fail = reject; });
      // The system's answer: native code calls it only once, and it unregisters itself afterwards
      const completion = registerBlock((status, raw) => {
        if (typeof status === 'string') {
          settle(status);
        } else {
          fail(new TypeError('requestTrackingAuthorization: the system answered with a ' +
                             'status this runtime does not know (' + raw + ')'));
        }
      }, true);
      try {
        nativeClassCallValue('ATTrackingManager',
                             'requestTrackingAuthorizationWithCompletionHandler:', [completion]);
      } catch (err) {
        // The request never went out; nobody will call this number
        releaseBlock(completion);
        fail(err);
      }
      return answered;
    }
  });

  // ---------- ASIdentifierManager ----------
  //
  // The advertising identifier: every app on a device reads the same value, and ad platforms use
  // it to recognize the same user. When the user hasn't authorized tracking, the system gives the
  // all-zero value.
  //
  // The wrapper obtained the first time sharedManager() is called is returned from then on.
  //
  // Despite the name shared, the system doesn't give the same object: measured, +sharedManager
  // creates a new one on every call (the two pointers differ, and isEqual: is NO too). Wrappers are
  // identified by native pointer, so without remembering it here, sharedManager() ===
  // sharedManager() would be false in JS. Remembering the first one costs nothing: the class has no
  // instance variables, and every instance reads the same.
  //
  // Kept in a closure rather than own(this, …): when the method is detached and called on its own,
  // this isn't the class
  let sharedManager = null;

  defineNativeClass('ASIdentifierManager', class ASIdentifierManager extends NSObject {
    constructor() { nativeOnly(new.target); }

    // The header has it as a class method (+sharedManager), not a class property, hence the
    // parentheses
    static sharedManager() {
      if (sharedManager === null) {
        sharedManager = nativeClassCall('ASIdentifierManager', 'sharedManager', []);
      }
      return sharedManager;
    }

    // An uppercase UUID string. Without authorization it is '00000000-0000-0000-0000-000000000000'
    get advertisingIdentifier() {
      requireNative(this, 'advertisingIdentifier');
      return nativeGet(this, 'advertisingIdentifier');
    }
  });
})
