// Device, run loop, haptic feedback, pasteboard, frame callbacks
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    FRAME_RATE_FIELDS,
    constructNative,
    defineNativeClass,
    disown,
    finalCheck,
    has,
    kSubscribe,
    nativeCall,
    nativeClassCall,
    nativeClassNames,
    nativeClassObject,
    nativeGet,
    nativeOnly,
    nativeSet,
    own,
    ownOne,
    requireNative,
    structArg,
    subscribeNative,
    toBoolean,
    toFrameRateRange,
    toNumber,
    toTextOrNull,
  } = ctx;

  defineNativeClass('NSRunLoop', class NSRunLoop extends NSObject {
    constructor() { nativeOnly(new.target); }
    // The system singleton is always alive, so the class itself holds on to its wrapper. Display
    // links' ownership edges hang off this wrapper, so it has to be a fixed root
    static get mainRunLoop() {
      return own(this, 'mainRunLoop', nativeClassObject('NSRunLoop', 'mainRunLoop'));
    }
  });

  // This device. Only the class-level singleton currentDevice, all read-only.
  //
  // For now only the items that never change. Battery, device orientation and proximity, which come
  // with change notifications, are a separate step
  defineNativeClass('UIDevice', class UIDevice extends NSObject {
    constructor() { nativeOnly(new.target); }
    static get currentDevice() { return nativeClassObject('UIDevice', 'currentDevice'); }

    // The name the user gave the device isn't available (since iOS 16). The header says it is a
    // synonym for model: true on a real device (always iPhone); on the simulator it is the
    // simulator's name (iPhone Air)
    get name() { requireNative(this, 'name'); return nativeGet(this, 'name'); }
    get model() { requireNative(this, 'model'); return nativeGet(this, 'model'); }
    get localizedModel() {
      requireNative(this, 'localizedModel');
      return nativeGet(this, 'localizedModel');
    }
    get systemName() { requireNative(this, 'systemName'); return nativeGet(this, 'systemName'); }
    // A string such as '26.1'. To compare versions, split it and convert to numbers; don't compare
    // the strings directly
    get systemVersion() {
      requireNative(this, 'systemVersion');
      return nativeGet(this, 'systemVersion');
    }
    get userInterfaceIdiom() {
      requireNative(this, 'userInterfaceIdiom');
      return nativeGet(this, 'userInterfaceIdiom');
    }
    // A UUID shared by the same developer's apps on this device. Changes if all of them are
    // uninstalled and reinstalled
    get identifierForVendor() {
      requireNative(this, 'identifierForVendor');
      return nativeGet(this, 'identifierForVendor');
    }
  });

  // ---- Haptic feedback ----
  //
  // Makes the phone vibrate. Three kinds: impact (a button pressed, something snapping into place),
  // selection (a picker wheel moved one step), notification (success / warning / failure).
  //
  // **No `new`**. ObjC's -init is already marked as to-be-deprecated in the header; its replacement
  // is a factory method bound to a view, and only that is offered here.
  function noFeedbackInit(newTarget, hint) {
    finalCheck(newTarget);   // report subclassing first if that's what it is
    throw new TypeError(
      'Illegal constructor: ' + (nativeClassNames.get(newTarget) || 'this class') +
      ' has no public initializer; use ' + hint);
  }
  const UIFeedbackGenerator = defineNativeClass('UIFeedbackGenerator',
                                                class UIFeedbackGenerator extends NSObject {
    constructor() {
      noFeedbackInit(new.target, 'one of its subclasses, e.g. ' +
        'UIImpactFeedbackGenerator.feedbackGeneratorWithStyle(style, { forView: view })');
    }
    // Gets the haptic engine ready ahead of time. Call it just before triggering to reduce latency
    prepare() { nativeCall(this, 'prepare', []); }
  });

  defineNativeClass('UIImpactFeedbackGenerator',
                    class UIImpactFeedbackGenerator extends UIFeedbackGenerator {
    constructor() {
      noFeedbackInit(new.target,
        'UIImpactFeedbackGenerator.feedbackGeneratorWithStyle(style, { forView: view })');
    }
    static feedbackGeneratorWithStyle(style, options) {
      const o = options || {};
      if (!(has(o, 'forView'))) {
        throw new TypeError('feedbackGeneratorWithStyle needs { forView }');
      }
      return nativeClassCall('UIImpactFeedbackGenerator',
                             'feedbackGeneratorWithStyle:forView:', [style, o.forView]);
    }
    impactOccurred() { nativeCall(this, 'impactOccurred', []); }
    // 0 to 1; 1 is the full strength of this kind of impact
    impactOccurredWithIntensity(intensity) {
      nativeCall(this, 'impactOccurredWithIntensity:', [toNumber(intensity, 'intensity')]);
    }
  });

  defineNativeClass('UISelectionFeedbackGenerator',
                    class UISelectionFeedbackGenerator extends UIFeedbackGenerator {
    constructor() {
      noFeedbackInit(new.target, 'UISelectionFeedbackGenerator.feedbackGeneratorForView(view)');
    }
    static feedbackGeneratorForView(view) {
      return nativeClassCall('UISelectionFeedbackGenerator', 'feedbackGeneratorForView:', [view]);
    }
    selectionChanged() { nativeCall(this, 'selectionChanged', []); }
  });

  defineNativeClass('UINotificationFeedbackGenerator',
                    class UINotificationFeedbackGenerator extends UIFeedbackGenerator {
    constructor() {
      noFeedbackInit(new.target,
        'UINotificationFeedbackGenerator.feedbackGeneratorForView(view)');
    }
    static feedbackGeneratorForView(view) {
      return nativeClassCall('UINotificationFeedbackGenerator', 'feedbackGeneratorForView:',
                             [view]);
    }
    notificationOccurred(type) { nativeCall(this, 'notificationOccurred:', [type]); }
  });

  // The system pasteboard. Only the class-level singleton generalPasteboard; for now it only
  // handles strings.
  //
  // Reading string actually fetches the content, and the system may ask the user first when it
  // comes from another app, so two queries that don't fetch the content are also provided:
  // hasStrings and changeCount
  defineNativeClass('UIPasteboard', class UIPasteboard extends NSObject {
    constructor() { nativeOnly(new.target); }
    // The system singleton is always alive, so the class itself holds on to its wrapper
    static get generalPasteboard() {
      return own(this, 'generalPasteboard',
                 nativeClassObject('UIPasteboard', 'generalPasteboard'));
    }

    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    get string() { requireNative(this, 'string'); return nativeGet(this, 'string'); }
    set string(value) { requireNative(this, 'string'); nativeSet(this, 'string', toTextOrNull(value)); }
    get hasStrings() { requireNative(this, 'hasStrings'); return nativeGet(this, 'hasStrings'); }
    get changeCount() {
      requireNative(this, 'changeCount');
      return nativeGet(this, 'changeCount');
    }
  });

  // A callback synchronized with the screen refresh.
  //
  // ```js
  // const link = new CADisplayLink();
  // link.addEventListener('tick', (e) => { box.layer.position = next(e.frame); });
  // link.addToRunLoop(NSRunLoop.mainRunLoop, { forMode: 'common' });
  // …
  // link.invalidate();
  // ```
  //
  // **Both gates must be open**: attach a listener and also call addToRunLoop; with either missing
  // nothing fires.
  //
  // In ObjC it is +displayLinkWithTarget:selector:, and target / selector have no JS counterpart,
  // so the runtime acts as the target itself and the JS side sees only events, the same approach as
  // control events.
  //
  // For everyday animation **prefer animate / CAAnimation**: those run in the render server and
  // keep going when the main thread is stuck; a display link needs JS on every frame and drops
  // frames as soon as the main thread is busy.
  // link -> { runLoop, modes }: which modes of which run loop it is on now
  const linkRunLoops = new WeakMap();

  defineNativeClass('CADisplayLink', class CADisplayLink extends NSObject {
    constructor() {
      super();
      constructNative(this, new.target, 'CADisplayLink', []);
    }

    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    // 'default' only runs normally and **stops while scrolling**; 'common' also runs during
    // scrolling. This is the most common display link pitfall.
    // The ownership edge goes the native way: **the run loop holds the link**, not the other way
    // round. Once added, the link must stay alive even if JS keeps no reference to it, since the
    // system keeps calling it.
    // The system doesn't tell us which modes a link is on, so we track it ourselves and let go only
    // when the last mode is removed or on invalidate
    addToRunLoop(runLoop, options) {
      const o = options || {};
      const mode = has(o, 'forMode') ? o.forMode : 'default';
      nativeCall(this, 'addToRunLoop:forMode:', [runLoop, mode]);
      let held = linkRunLoops.get(this);
      if (held === undefined) linkRunLoops.set(this, (held = { runLoop, modes: new Set() }));
      held.modes.add(String(mode));
      ownOne(runLoop, 'displayLinks', this);
    }
    removeFromRunLoop(runLoop, options) {
      const o = options || {};
      const mode = has(o, 'forMode') ? o.forMode : 'default';
      nativeCall(this, 'removeFromRunLoop:forMode:', [runLoop, mode]);
      const held = linkRunLoops.get(this);
      if (held === undefined) return;
      held.modes.delete(String(mode));
      if (held.modes.size === 0) {
        disown(runLoop, 'displayLinks', this);
        linkRunLoops.delete(this);
      }
    }
    // Removes it from all modes. After that it can never start again; to get a new one, `new`
    // another
    invalidate() {
      nativeCall(this, 'invalidate', []);
      const held = linkRunLoops.get(this);
      if (held === undefined) return;
      disown(held.runLoop, 'displayLinks', this);
      linkRunLoops.delete(this);
    }

    // The next three are all in **seconds**, as in ObjC. The reference point is device boot, not
    // Date.now(), so they are only useful for computing differences
    get timestamp() { requireNative(this, 'timestamp'); return nativeGet(this, 'timestamp'); }
    get duration() { requireNative(this, 'duration'); return nativeGet(this, 'duration'); }
    // The frame to render for. Use this for prediction, not timestamp
    get targetTimestamp() {
      requireNative(this, 'targetTimestamp');
      return nativeGet(this, 'targetTimestamp');
    }
    // Paused isn't removed: it is still on the run loop, and setting it back to false resumes
    get isPaused() { requireNative(this, 'isPaused'); return nativeGet(this, 'isPaused'); }
    set isPaused(value) { requireNative(this, 'isPaused'); nativeSet(this, 'isPaused', toBoolean(value)); }
    // The desired frame rate. Defaults to all three 0 = follow the hardware
    get preferredFrameRateRange() {
      requireNative(this, 'preferredFrameRateRange');
      return toFrameRateRange(nativeGet(this, 'preferredFrameRateRange'));
    }
    set preferredFrameRateRange(value) {
      requireNative(this, 'preferredFrameRateRange');
      nativeSet(this, 'preferredFrameRateRange',
                structArg(value, FRAME_RATE_FIELDS, 'preferredFrameRateRange'));
    }
  });

  // Transactions. They govern **implicit animations**: when you change a property of a standalone
  // sublayer outside a UIKit animation block, Core Animation gives it a 0.25-second animation by
  // default. setDisableActions is the only way to turn that off, and begin / commit come in pairs.
  //
  // All class methods and no instances, so there is no constructor.

})
