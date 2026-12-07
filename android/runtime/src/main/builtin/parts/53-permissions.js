// Runtime permissions: whether the App has one (application.checkSelfPermission), asking the user
// (activity.requestPermissions) and whether to explain first
// (activity.shouldShowRequestPermissionRationale). The native side is PermissionsDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Members are added to the existing Application (21-application.js) and
// Activity (10-view.js) without changing those files.
//
// - Names are the full permission names, Java's own strings and the same ones written in
//   nacre.config.json's permissions ('android.permission.CAMERA'). They are not an enum: the set is
//   open (other apps define permissions of their own).
// - checkSelfPermission is Context's in Java; here it is only on application: the answer is the
//   App's, the same from any activity. 'granted' or 'denied' (Java's PERMISSION_*); a name that is
//   not declared, or that the system does not have, is 'denied'.
// - requestPermissions is checked on the spot: a sequence of names (any iterable object; a string
//   does not count), not empty, every name declared in the App's manifest (read once: it does not
//   change while the App runs), and no other request waiting on this activity (Android runs one at
//   a time). It resolves to { name: 'granted' | 'denied' }, one key per name in the order asked,
//   duplicates once. Nothing is asked when everything is already granted. The activity destroyed
//   while waiting rejects with AbortError.
// - There is no change event: Android sends none. Revoking in Settings kills the App's process;
//   granting there says nothing, so JS reads the state again when it needs it (on resume, say).
(function (ctx) {
  'use strict';

  const {
    Activity,
    Application,
    application,
    define,
    describeValue,
    isDestroyed,
    nativeCall,
    nativeCallAsync,
    nativeGet,
    toText,
  } = ctx;

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const failed = (method, on) => "Failed to execute '" + method + "' on '" + on + "'";

  function requireArgument(count, method, on) {
    if (count < 1) throw new TypeError(failed(method, on) + ': 1 argument required, but only 0 present.');
  }

  // A permission name: a string per Web IDL (null and undefined give the empty string); empty throws
  function permissionName(v, method, on) {
    const name = toText(v);
    if (name === '') throw new TypeError(failed(method, on) + ': the permission name is empty');
    return name;
  }

  function destroyedError(method) {
    return new ctx.DOMException(failed(method, 'Activity') + ': the activity has been destroyed', 'InvalidStateError');
  }

  // What the App's manifest declares: nacre.config.json's permissions and what libraries add
  let declared = null;
  function declaredPermissions() {
    if (declared === null) declared = Object.freeze(nativeGet(application, '@requestedPermissions'));
    return declared;
  }

  // Whether the App has this permission now: 'granted' or 'denied'
  define(Application.prototype, 'checkSelfPermission', function checkSelfPermission(permission) {
    requireArgument(arguments.length, 'checkSelfPermission', 'Application');
    const name = permissionName(permission, 'checkSelfPermission', 'Application');
    return nativeCall(this, 'checkSelfPermission', [name]);
  });

  // Whether the system suggests explaining why the App needs this permission before asking: true
  // after the user has denied it once (and not "don't ask again")
  define(Activity.prototype, 'shouldShowRequestPermissionRationale', function shouldShowRequestPermissionRationale(permission) {
    requireArgument(arguments.length, 'shouldShowRequestPermissionRationale', 'Activity');
    const name = permissionName(permission, 'shouldShowRequestPermissionRationale', 'Activity');
    if (isDestroyed(this)) throw destroyedError('shouldShowRequestPermissionRationale');
    return nativeCall(this, 'shouldShowRequestPermissionRationale', [name]);
  });

  // Activities with a request waiting for its answer
  const waiting = new WeakSet();

  // Asks the user for these permissions with the system's dialog
  define(Activity.prototype, 'requestPermissions', function requestPermissions(permissions) {
    const what = failed('requestPermissions', 'Activity');
    requireArgument(arguments.length, 'requestPermissions', 'Activity');
    if (!isObject(permissions) || typeof permissions[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': expected an array of permission names, got ' + describeValue(permissions));
    }
    const names = [];
    for (const v of permissions) {
      const name = toText(v);
      if (!names.includes(name)) names.push(name);
    }
    if (names.length === 0) throw new RangeError(what + ': at least one permission name is required');
    const known = declaredPermissions();
    for (const name of names) {
      if (!known.includes(name)) {
        throw new TypeError(what + ': ' + JSON.stringify(name) + " is not declared in the App's manifest; " +
                            'add it to "permissions" in nacre.config.json. Declared: ' +
                            (known.length > 0 ? known.join(' / ') : 'none'));
      }
    }
    if (isDestroyed(this)) throw destroyedError('requestPermissions');
    if (waiting.has(this)) {
      throw new ctx.DOMException(what + ': another permission request on this activity is still waiting for its answer',
                                 'InvalidStateError');
    }
    waiting.add(this);
    const done = () => { waiting.delete(this); };
    let answer;
    try {
      answer = nativeCallAsync(this, 'requestPermissions', [names]);
    } catch (err) {
      done();
      throw err;
    }
    return answer.then(
      (result) => { done(); return result; },
      (err) => { done(); throw err; },
    );
  });
})
