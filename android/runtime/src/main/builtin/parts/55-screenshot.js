// Screenshot detection (Android 14 and later): the activity's screenshot event. The native side is
// ScreenCaptureDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. The event is added to the existing Activity without changing its file.
//
// - A plain Event, dispatched on the next turn, not cancelable: the system tells after the
//   screenshot was taken and nothing can stop it.
// - The runtime registers with the system when the first listener is added and unregisters when
//   the last one is removed.
// - It needs the normal permission android.permission.DETECT_SCREEN_CAPTURE (nacre.config.json's
//   permissions). Without it adding a listener logs a warning and the event never comes. Before
//   Android 14 the event never comes either, without a warning.
(function (ctx) {
  'use strict';

  const {
    Activity,
    isDestroyed,
    kSubscribe,
    nativeClassCallValue,
    subscribeNative,
  } = ctx;

  // Asked once: the manifest does not change while the App runs
  let permitted;
  const hasSdk34 = nativeClassCallValue('@build', 'hasSdk', [34]) === true;

  const baseSubscribe = Activity.prototype[kSubscribe];
  Activity.prototype[kSubscribe] = function (type, on) {
    if (type !== 'screenshot') {
      baseSubscribe.call(this, type, on);
      return;
    }
    if (!hasSdk34 || isDestroyed(this)) return;
    if (permitted === undefined) permitted = nativeClassCallValue('@screenCapture', 'permitted', []) === true;
    if (!permitted) {
      if (on) {
        console.warn("[Nacre] screenshot: the App does not declare android.permission.DETECT_SCREEN_CAPTURE " +
                     "(add it to nacre.config.json's permissions); the event will not be sent");
      }
      return;
    }
    subscribeNative(this, type, on);
  };
})
