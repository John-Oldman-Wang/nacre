// The JS half of camera preview and code scanning: the AVCaptureSession group. The native half
// is in NacreAVCapture.mm; why it is built this way is at the top of that file.
//
// This is the capability package's own part: it ships with NacreAVCapture.framework, and the
// runtime calls it once with the same ctx after all of the core parts have run.
//
// Native classes: AVCaptureDevice, AVCaptureInput / AVCaptureDeviceInput,
// AVCaptureOutput / AVCaptureMetadataOutput, AVCaptureSession,
// AVCaptureVideoPreviewLayer.
// JS values: AVMetadataObject / AVMetadataMachineReadableCodeObject (carried by the detect event).
(function (ctx) {
  'use strict';

  const {
    POINT_FIELDS,
    RECT_FIELDS,
    constructNative,
    define,
    Event,
    defineNativeClass,
    describeValue,
    disown,
    dispatchEventOn,
    has,
    internalEventHandlers,
    kSubscribe,
    nativeCall,
    nativeCallAsync,
    nativeCallObject,
    nativeClassCall,
    nativeClassCallValue,
    nativeClassObject,
    nativeClasses,
    nativeGet,
    nativeGetObjectArray,
    nativeGetOwned,
    nativeOnly,
    nativeSet,
    nativeSetOwned,
    own,
    ownAll,
    ownOne,
    requireNative,
    shellOnly,
    structArg,
    subscribeNative,
    toNumber,
    toPoint,
    toRect,
    toText,
  } = ctx;

  // ---------- Two handle classes internal to the runtime, not put on the global object ----------
  //
  // NacreMetadataBatch: the native objects recognized in one frame (handed back when converting
  // to the layer)
  // NacreAVCaptureAccess: requestAccessForMediaType goes through the async channel, which needs an
  // object
  class NacreMetadataBatch {}
  class NacreAVCaptureAccess {}
  nativeClasses.NacreMetadataBatch = NacreMetadataBatch;
  nativeClasses.NacreAVCaptureAccess = NacreAVCaptureAccess;

  let access = null;
  function accessHandle() {
    if (access === null) access = nativeClassObject('AVCaptureDevice', 'nacre:access');
    return access;
  }

  // Methods that return a Promise reject per Web IDL on bad arguments rather than throwing
  // synchronously
  function promising(fn) {
    try {
      return Promise.resolve(fn());
    } catch (err) {
      return Promise.reject(err);
    }
  }

  // ---------- Camera ----------

  const AVCaptureDevice = defineNativeClass('AVCaptureDevice', class AVCaptureDevice extends NSObject {
    constructor() { nativeOnly(new.target); }

    // ---- Class methods ----
    static authorizationStatusForMediaType(mediaType) {
      return nativeClassCallValue('AVCaptureDevice', 'authorizationStatusForMediaType:', [mediaType]);
    }
    static requestAccessForMediaType(mediaType) {
      return promising(() => nativeCallAsync(accessHandle(), 'requestAccessForMediaType:', [mediaType]));
    }
    static defaultDeviceWithMediaType(mediaType) {
      return nativeClassCall('AVCaptureDevice', 'defaultDeviceWithMediaType:', [mediaType]);
    }
    // options: no mediaType means unrestricted; no position means 'unspecified'
    static defaultDeviceWithDeviceType(deviceType, options) {
      const o = options == null ? {} : options;
      return nativeClassCall('AVCaptureDevice', 'defaultDeviceWithDeviceType:mediaType:position:', [
        deviceType, has(o, 'mediaType') ? o.mediaType : null,
        has(o, 'position') ? o.position : 'unspecified',
      ]);
    }

    // ---- Which one it is ----
    get uniqueID() { requireNative(this, 'uniqueID'); return nativeGet(this, 'uniqueID'); }
    get localizedName() { requireNative(this, 'localizedName'); return nativeGet(this, 'localizedName'); }
    get position() { requireNative(this, 'position'); return nativeGet(this, 'position'); }

    // ---- The right to change settings ----
    // Failing to get it isn't a bad argument; throw the NSError the system gives
    lockForConfiguration() {
      const failure = nativeCall(this, 'lockForConfiguration', []);
      if (failure !== null) {
        throw ctx.makeError('NSError', 'lockForConfiguration failed: ' + failure.message, failure);
      }
    }
    unlockForConfiguration() { nativeCall(this, 'unlockForConfiguration', []); }

    // ---- Torch ----
    get hasTorch() { requireNative(this, 'hasTorch'); return nativeGet(this, 'hasTorch'); }
    get isTorchAvailable() {
      requireNative(this, 'isTorchAvailable');
      return nativeGet(this, 'isTorchAvailable');
    }
    get torchMode() { requireNative(this, 'torchMode'); return nativeGet(this, 'torchMode'); }
    set torchMode(value) { requireNative(this, 'torchMode'); nativeSet(this, 'torchMode', value); }

    // ---- Zoom ----
    get videoZoomFactor() { requireNative(this, 'videoZoomFactor'); return nativeGet(this, 'videoZoomFactor'); }
    set videoZoomFactor(value) {
      requireNative(this, 'videoZoomFactor');
      nativeSet(this, 'videoZoomFactor', toNumber(value, 'videoZoomFactor'));
    }
    get minAvailableVideoZoomFactor() {
      requireNative(this, 'minAvailableVideoZoomFactor');
      return nativeGet(this, 'minAvailableVideoZoomFactor');
    }
    get maxAvailableVideoZoomFactor() {
      requireNative(this, 'maxAvailableVideoZoomFactor');
      return nativeGet(this, 'maxAvailableVideoZoomFactor');
    }
    rampToVideoZoomFactor(factor, options) {
      const o = options == null ? {} : options;
      if (!has(o, 'withRate')) throw new TypeError('rampToVideoZoomFactor needs options.withRate');
      nativeCall(this, 'rampToVideoZoomFactor:withRate:',
                 [toNumber(factor, 'rampToVideoZoomFactor'), toNumber(o.withRate, 'withRate')]);
    }
    cancelVideoZoomRamp() { nativeCall(this, 'cancelVideoZoomRamp', []); }

    // ---- Focus ----
    get focusMode() { requireNative(this, 'focusMode'); return nativeGet(this, 'focusMode'); }
    set focusMode(value) { requireNative(this, 'focusMode'); nativeSet(this, 'focusMode', value); }
    isFocusModeSupported(focusMode) { return nativeCall(this, 'isFocusModeSupported:', [focusMode]); }
    get isFocusPointOfInterestSupported() {
      requireNative(this, 'isFocusPointOfInterestSupported');
      return nativeGet(this, 'isFocusPointOfInterestSupported');
    }
    get focusPointOfInterest() {
      requireNative(this, 'focusPointOfInterest');
      return toPoint(nativeGet(this, 'focusPointOfInterest'));
    }
    set focusPointOfInterest(value) {
      requireNative(this, 'focusPointOfInterest');
      nativeSet(this, 'focusPointOfInterest', structArg(value, POINT_FIELDS, 'focusPointOfInterest'));
    }
    get autoFocusRangeRestriction() {
      requireNative(this, 'autoFocusRangeRestriction');
      return nativeGet(this, 'autoFocusRangeRestriction');
    }
    set autoFocusRangeRestriction(value) {
      requireNative(this, 'autoFocusRangeRestriction');
      nativeSet(this, 'autoFocusRangeRestriction', value);
    }
  });

  // ---------- Inputs ----------

  const AVCaptureInput = defineNativeClass('AVCaptureInput', class AVCaptureInput extends NSObject {
    constructor() {
      super();
      shellOnly(new.target, AVCaptureInput, 'AVCaptureInput');
    }
  });

  defineNativeClass('AVCaptureDeviceInput', class AVCaptureDeviceInput extends AVCaptureInput {
    constructor(device) {
      if (!(device instanceof AVCaptureDevice)) {
        throw new TypeError('AVCaptureDeviceInput needs an AVCaptureDevice, got ' + describeValue(device));
      }
      super();
      // The arguments are right but the system still can't create it (no authorization, the camera is
      // in use): not an argument error, so throw NSError.
      // The construction channel can bring back only a message; domain and code can't come back
      try {
        constructNative(this, new.target, 'AVCaptureDeviceInput', [device]);
      } catch (err) {
        throw ctx.makeError('NSError',
                            'cannot open this camera: ' + (err instanceof Error ? err.message : String(err)));
      }
      own(this, 'device', device);
    }
    get device() { requireNative(this, 'device'); return nativeGetOwned(this, 'device'); }
  });

  // ---------- Outputs ----------

  const AVCaptureOutput = defineNativeClass('AVCaptureOutput', class AVCaptureOutput extends NSObject {
    constructor() {
      super();
      shellOnly(new.target, AVCaptureOutput, 'AVCaptureOutput');
    }
  });

  defineNativeClass('AVCaptureMetadataOutput', class AVCaptureMetadataOutput extends AVCaptureOutput {
    constructor() {
      super();
      constructNative(this, new.target, 'AVCaptureMetadataOutput', []);
    }
    get availableMetadataObjectTypes() {
      requireNative(this, 'availableMetadataObjectTypes');
      return nativeGet(this, 'availableMetadataObjectTypes');
    }
    get metadataObjectTypes() {
      requireNative(this, 'metadataObjectTypes');
      return nativeGet(this, 'metadataObjectTypes');
    }
    set metadataObjectTypes(value) {
      requireNative(this, 'metadataObjectTypes');
      if (value === null || typeof value !== 'object' || typeof value[Symbol.iterator] !== 'function') {
        throw new TypeError('metadataObjectTypes must be an array of type names, got ' + describeValue(value));
      }
      nativeSet(this, 'metadataObjectTypes', Array.from(value, (name) => String(name)));
    }
    get rectOfInterest() {
      requireNative(this, 'rectOfInterest');
      return toRect(nativeGet(this, 'rectOfInterest'));
    }
    set rectOfInterest(value) {
      requireNative(this, 'rectOfInterest');
      nativeSet(this, 'rectOfInterest', structArg(value, RECT_FIELDS, 'rectOfInterest'));
    }
    // detect
    [kSubscribe](type, on) { subscribeNative(this, type, on); }
  });

  // ---------- Recognized values ----------
  //
  // Only the runtime can create them: the constructor checks for this token
  const kInternal = Symbol('AVCapture');
  // value -> which batch it came from and its index there. Handed back to native code when
  // converting to the layer
  const sources = new WeakMap();

  function readOnlyField(target, name, value) {
    Object.defineProperty(target, name, {
      enumerable: true,
      get: () => value,
      set() { throw new TypeError(name + ' is read-only'); },
    });
  }

  const AVMetadataObject = define(globalThis, 'AVMetadataObject', class AVMetadataObject {
    constructor(token, fields) {
      if (token !== kInternal) {
        throw new TypeError('Illegal constructor: AVMetadataObject comes from the detect event of ' +
                            'AVCaptureMetadataOutput');
      }
      readOnlyField(this, 'type', fields.type);
      readOnlyField(this, 'bounds', toRect(fields.bounds));
      if (new.target === AVMetadataObject) Object.preventExtensions(this);
    }
  });

  const AVMetadataMachineReadableCodeObject = define(globalThis, 'AVMetadataMachineReadableCodeObject',
    class AVMetadataMachineReadableCodeObject extends AVMetadataObject {
      constructor(token, fields) {
        super(token, fields);
        readOnlyField(this, 'stringValue', fields.stringValue === undefined ? null : fields.stringValue);
        readOnlyField(this, 'corners', Object.freeze((fields.corners || []).map(toPoint)));
        Object.preventExtensions(this);
      }
    });

  // A batch -> a list of values. Native code gives null for types it doesn't recognize; drop
  // them here
  function valuesFrom(batch) {
    const list = nativeCall(batch, 'nacre:describe', []);
    const values = [];
    (Array.isArray(list) ? list : []).forEach((fields, index) => {
      if (fields === null || typeof fields !== 'object') return;
      const value = 'corners' in fields
        ? new AVMetadataMachineReadableCodeObject(kInternal, fields)
        : new AVMetadataObject(kInternal, fields);
      sources.set(value, { batch, index });
      values.push(value);
    });
    return values;
  }

  // ---------- Event classes ----------
  const AVCaptureMetadataOutputDetectEvent = ctx.defineEventClass(
    'AVCaptureMetadataOutputDetectEvent', Event, { objects: ['frozenArray', () => Object.freeze([])] });
  ctx.defineEventClass('AVCaptureSessionInterruptEvent', Event, { reason: ['string?', null] });
  ctx.defineEventClass('AVCaptureSessionRuntimeErrorEvent', Event, { error: ['NSError?', null] });
  // Session error: the system's NSError is brought over as is and built into an NSError
  ctx.eventFieldConverters.set('AVCaptureSessionRuntimeErrorEvent', (fields) => ({
    error: ctx.makeError('NSError', fields.message, fields),
  }));

  // Native code dispatches a frame's batch on the output as the internal event @detect: build the
  // values and dispatch detect.
  // A native notification, dispatched on the next turn, not cancelable
  internalEventHandlers.set('@detect', (output, batch) => {
    if (batch === null || batch === undefined) return;
    const objects = valuesFrom(batch);
    if (objects.length === 0) return;
    dispatchEventOn(output, new AVCaptureMetadataOutputDetectEvent('detect', { objects }));
  });

  // ---------- Session ----------

  function requireOf(cls, value, what) {
    if (!(value instanceof cls)) {
      throw new TypeError(what + ' needs an ' + cls.name + ', got ' + describeValue(value));
    }
    return value;
  }

  const AVCaptureSession = defineNativeClass('AVCaptureSession', class AVCaptureSession extends NSObject {
    constructor() {
      super();
      constructNative(this, new.target, 'AVCaptureSession', []);
    }

    // ---- Inputs and outputs: the session holds the objects added to it ----
    canSetSessionPreset(preset) {
      requireNative(this, 'canSetSessionPreset');
      return nativeCall(this, 'canSetSessionPreset:', [toText(preset)]);
    }
    canAddInput(input) {
      return nativeCall(this, 'canAddInput:', [requireOf(AVCaptureInput, input, 'canAddInput')]);
    }
    addInput(input) {
      nativeCall(this, 'addInput:', [requireOf(AVCaptureInput, input, 'addInput')]);
      ownOne(this, 'inputs', input);
    }
    removeInput(input) {
      nativeCall(this, 'removeInput:', [requireOf(AVCaptureInput, input, 'removeInput')]);
      disown(this, 'inputs', input);
    }
    canAddOutput(output) {
      return nativeCall(this, 'canAddOutput:', [requireOf(AVCaptureOutput, output, 'canAddOutput')]);
    }
    addOutput(output) {
      nativeCall(this, 'addOutput:', [requireOf(AVCaptureOutput, output, 'addOutput')]);
      ownOne(this, 'outputs', output);
    }
    removeOutput(output) {
      nativeCall(this, 'removeOutput:', [requireOf(AVCaptureOutput, output, 'removeOutput')]);
      disown(this, 'outputs', output);
    }
    // Rebuild the whole mirror from the native truth
    get inputs() {
      requireNative(this, 'inputs');
      return ownAll(this, 'inputs', nativeGetObjectArray(this, 'inputs'));
    }
    get outputs() {
      requireNative(this, 'outputs');
      return ownAll(this, 'outputs', nativeGetObjectArray(this, 'outputs'));
    }

    get sessionPreset() { requireNative(this, 'sessionPreset'); return nativeGet(this, 'sessionPreset'); }
    set sessionPreset(value) { requireNative(this, 'sessionPreset'); nativeSet(this, 'sessionPreset', value); }

    beginConfiguration() { nativeCall(this, 'beginConfiguration', []); }
    commitConfiguration() { nativeCall(this, 'commitConfiguration', []); }

    // ---- Start and stop: done in the background, settled when done ----
    startRunning() {
      return promising(() => nativeCallAsync(this, 'startRunning', [])).then(() => undefined);
    }
    stopRunning() {
      return promising(() => nativeCallAsync(this, 'stopRunning', [])).then(() => undefined);
    }
    get isRunning() { requireNative(this, 'isRunning'); return nativeGet(this, 'isRunning'); }
    get isInterrupted() { requireNative(this, 'isInterrupted'); return nativeGet(this, 'isInterrupted'); }

    // start, stop, interrupt, interruptend, runtimeerror
    [kSubscribe](type, on) { subscribeNative(this, type, on); }
  });

  // ---------- Preview layer ----------

  defineNativeClass('AVCaptureVideoPreviewLayer', class AVCaptureVideoPreviewLayer extends CALayer {
    constructor(session) {
      requireOf(AVCaptureSession, session, 'AVCaptureVideoPreviewLayer');
      super();
      constructNative(this, new.target, 'AVCaptureVideoPreviewLayer', [session]);
      own(this, 'session', session);
    }
    get session() { requireNative(this, 'session'); return nativeGetOwned(this, 'session'); }
    set session(value) { requireNative(this, 'session'); nativeSetOwned(this, 'session', value); }
    get videoGravity() { requireNative(this, 'videoGravity'); return nativeGet(this, 'videoGravity'); }
    set videoGravity(value) { requireNative(this, 'videoGravity'); nativeSet(this, 'videoGravity', value); }

    transformedMetadataObjectForMetadataObject(metadataObject) {
      const source = metadataObject !== null && typeof metadataObject === 'object'
        ? sources.get(metadataObject) : undefined;
      if (source === undefined) {
        throw new TypeError('transformedMetadataObjectForMetadataObject needs an object from a detect ' +
                            'event, got ' + describeValue(metadataObject));
      }
      const batch = nativeCallObject(this, 'transformedMetadataObjectForMetadataObject:',
                                     [source.batch, source.index]);
      if (batch === null) return null;
      const values = valuesFrom(batch);
      return values.length > 0 ? values[0] : null;
    }
    metadataOutputRectOfInterestForRect(rect) {
      return toRect(nativeCall(this, 'metadataOutputRectOfInterestForRect:',
                               [structArg(rect, RECT_FIELDS, 'metadataOutputRectOfInterestForRect')]));
    }
    captureDevicePointOfInterestForPoint(point) {
      return toPoint(nativeCall(this, 'captureDevicePointOfInterestForPoint:',
                                [structArg(point, POINT_FIELDS, 'captureDevicePointOfInterestForPoint')]));
    }
    pointForCaptureDevicePointOfInterest(point) {
      return toPoint(nativeCall(this, 'pointForCaptureDevicePointOfInterest:',
                                [structArg(point, POINT_FIELDS, 'pointForCaptureDevicePointOfInterest')]));
    }
  });
})
