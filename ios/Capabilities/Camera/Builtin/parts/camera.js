// The JS half of taking photos: UIImagePickerController.
//
// This is **the capability package's own part**: it isn't in the core but ships with
// NacreCamera.framework (Builtin/parts/). It is written like the core parts, with the whole file
// one function expression, and the runtime calls it once with the same ctx after all of the core
// parts have run.
(function (ctx) {
  'use strict';

  const {
    Event,
    constructNative,
    defineNativeClass,
    dispatchEventOn,
    internalEventHandlers,
    nativeCall,
    nativeCallObject,
    nativeClassCallValue,
    nativeGet,
    nativeSet,
    requireNative,
    toBoolean,
    toRect,
  } = ctx;

  // cameraDevice and cameraFlashMode mean something only when the source is the camera. The read
  // channel has no error outlet, so native code answers through the return value, turned into a
  // throw here: null when the source isn't the camera; { error } when the system threw while
  // reading
  function cameraOnly(value, name) {
    if (value === null) {
      throw new TypeError(
        name + ' is only available when sourceType is "camera"; set sourceType first');
    }
    if (typeof value === 'object') throw new TypeError(value.error);
    return value;
  }

  // ---- The system camera UI ----
  //
  // It is a page, presented with the page's presentViewController(). When the user takes a photo
  // and taps "Use Photo", pick is dispatched; tapping Cancel dispatches cancel;
  // **in neither case does the system dismiss it by itself**; call dismissViewController() in the
  // listener.
  //
  // In ObjC it inherits from UINavigationController; here it inherits from UIViewController: that
  // navigation stack is private to the system (Apple's documentation says its view hierarchy must
  // not be modified), and navigation controller events would take over the delegate, which is
  // exactly where the photo result comes from. So the navigation members (pushViewController,
  // viewControllers, show…) aren't here
  defineNativeClass('UIImagePickerController',
                    class UIImagePickerController extends UIViewController {
    constructor() {
      super();
      constructNative(this, new.target, 'UIImagePickerController', []);
    }

    // What this device can do. A wrong enum value is thrown by native code, listing what can be
    // written
    static isSourceTypeAvailable(sourceType) {
      return nativeClassCallValue('UIImagePickerController', 'isSourceTypeAvailable:',
                                  [sourceType]);
    }
    static isCameraDeviceAvailable(cameraDevice) {
      return nativeClassCallValue('UIImagePickerController', 'isCameraDeviceAvailable:',
                                  [cameraDevice]);
    }
    static isFlashAvailableForCameraDevice(cameraDevice) {
      return nativeClassCallValue('UIImagePickerController',
                                  'isFlashAvailableForCameraDevice:', [cameraDevice]);
    }

    // Reading gives the system's fact: 'photoLibrary' right after creation. Writing accepts only
    // 'camera': the other two pick from the photo library, which is @nacrejs/photos' job; writing
    // 'camera' on a device where the camera source is unavailable throws too
    get sourceType() { requireNative(this, 'sourceType'); return nativeGet(this, 'sourceType'); }
    set sourceType(value) { requireNative(this, 'sourceType'); nativeSet(this, 'sourceType', value); }

    // After taking the photo, let the user move and scale it to crop. When on, the event also
    // carries editedImage and cropRect
    get allowsEditing() { requireNative(this, 'allowsEditing'); return nativeGet(this, 'allowsEditing'); }
    set allowsEditing(value) {
      requireNative(this, 'allowsEditing');
      nativeSet(this, 'allowsEditing', toBoolean(value));
    }

    // The two below can be read and written only when sourceType is 'camera'
    get cameraDevice() {
      requireNative(this, 'cameraDevice');
      return cameraOnly(nativeGet(this, 'cameraDevice'), 'cameraDevice');
    }
    set cameraDevice(value) { requireNative(this, 'cameraDevice'); nativeSet(this, 'cameraDevice', value); }
    get cameraFlashMode() {
      requireNative(this, 'cameraFlashMode');
      return cameraOnly(nativeGet(this, 'cameraFlashMode'), 'cameraFlashMode');
    }
    set cameraFlashMode(value) {
      requireNative(this, 'cameraFlashMode');
      nativeSet(this, 'cameraFlashMode', value);
    }
  });

  // A photo was taken. Native code sends this internal event first: the payload crosses the bridge
  // as JSON and can't carry an image, so it carries only a number and the crop rect, and the image
  // stays on the native side until fetched here by number. After fetching, that entry is released
  // and the public event is dispatched.
  //
  // Field names follow the keys of the info dictionary the system gives
  // (UIImagePickerControllerOriginalImage…)
  const UIImagePickerControllerMediaEvent = ctx.defineEventClass(
    'UIImagePickerControllerMediaEvent', Event, {
      originalImage: ['UIImage?', null], editedImage: ['UIImage?', null], cropRect: ['CGRect?', null],
    });
  internalEventHandlers.set('@imagepicked', (picker, payload) => {
    const token = payload.token;
    const originalImage = nativeCallObject(picker, 'nacre:takeImage:', [token, 'original']);
    const editedImage = nativeCallObject(picker, 'nacre:takeImage:', [token, 'edited']);
    nativeCall(picker, 'nacre:dropResult:', [token]);
    dispatchEventOn(picker, new UIImagePickerControllerMediaEvent('pick', {
      originalImage, editedImage, cropRect: toRect(payload.cropRect),
    }));
  });
})
