// The user's accessibility settings on AccessibilityManager: the color and thickness of the screen
// reader's focus box (Android 12 and later), whether audio description is requested (Android 13 and
// later), whether high contrast text is on (Android 16 and later), and the change events of the
// last two. The native side is AccessibilitySettingsDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Members are added to the existing AccessibilityManager (44-accessibility.js)
// without changing that file.
//
// All four are read-only and ask the system on every read (the user changes them in Settings).
// audiodescriptionrequestedchange and highcontrasttextenabledchange carry no data and are dispatched
// on the next turn; the focus box has no change notification in Java, so it has no event. Members
// that only exist from a later Android are missing on older systems.
(function (ctx) {
  'use strict';

  const { colorText, kSubscribe, nativeClassCallValue, nativeGet, subscribeNative } = ctx;
  const { AccessibilityManager } = globalThis;

  const hasSdk = (level) => nativeClassCallValue('@build', 'hasSdk', [level]) === true;
  const proto = AccessibilityManager.prototype;
  const getter = (name, get) => Object.defineProperty(proto, name, { get, enumerable: false, configurable: true });

  if (hasSdk(31)) {
    // The color of the box the screen reader draws around what it is reading, as a color string
    getter('accessibilityFocusColor', function () { return colorText(nativeGet(this, 'accessibilityFocusColor')); });
    // How thick that box's line is, dp
    getter('accessibilityFocusStrokeWidth', function () { return nativeGet(this, 'accessibilityFocusStrokeWidth'); });
  }
  if (hasSdk(33)) {
    // The user asked for audio description (a narration of what is on screen) in videos by default
    getter('isAudioDescriptionRequested', function () { return nativeGet(this, 'isAudioDescriptionRequested'); });
  }
  if (hasSdk(36)) {
    // The user turned on high contrast text
    getter('isHighContrastTextEnabled', function () { return nativeGet(this, 'isHighContrastTextEnabled'); });
  }

  // The two change events subscribe on the native side; the rest go to AccessibilityManager's own
  const events = new Set();
  if (hasSdk(33)) events.add('audiodescriptionrequestedchange');
  if (hasSdk(36)) events.add('highcontrasttextenabledchange');
  const subscribe = proto[kSubscribe];
  Object.defineProperty(proto, kSubscribe, {
    value: function (type, on) {
      if (events.has(type)) subscribeNative(this, type, on);
      else subscribe.call(this, type, on);
    },
    enumerable: false,
    configurable: true,
    writable: true,
  });
})
