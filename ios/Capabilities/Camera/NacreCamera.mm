// Taking photos: the system camera UI, UIImagePickerController. Only the "camera" source, and
// only photos.
//
// This is a capability package (@nacrejs/camera), not part of the core: apps that use it must put
// NSCameraUsageDescription in their own Info.plist, and not every app should be required to write
// that sentence. So this file uses only the header meant for capability packages and doesn't
// touch the core's internal header NacreBridge.h.
//
// It is a page, presented and dismissed via the core's existing presentViewController /
// dismissViewController, which this file doesn't touch. This file handles four things:
//   - Class methods: whether the camera source is available, which cameras exist, whether there
//     is a flash
//   - Construction, and four properties (sourceType / allowsEditing / cameraDevice /
//     cameraFlashMode)
//   - The delegate's two methods -> two events (pick / cancel)
//   - All event subscriptions on this page are claimed here (see CameraSetSubscription for why)
//
// Not done: picking from the photo library (another package), recording video, drawing a custom
// camera UI (cameraOverlayView / showsCameraControls / takePicture).
#import <Nacre/NacreExtension.h>

#import <UIKit/UIKit.h>
#import <objc/runtime.h>

// Associated object key: UIImagePickerController -> NacreImagePickerDelegate.
// picker.delegate is weak, so the delegate object is held through the associated object
static const void* kNacreImagePickerDelegateKey = &kNacreImagePickerDelegateKey;

// A photo was taken (the user tapped "Use Photo" in the camera UI). Named after the delegate
// method imagePickerController:didFinishPickingMediaWithInfo:, the same way as navigation's show
// and the list's itemselect
static NSString* const kNacreCameraFinishEvent = @"pick";
// The user tapped Cancel. imagePickerControllerDidCancel:
static NSString* const kNacreCameraCancelEvent = @"cancel";
// An event internal to the runtime: a photo was taken. On receiving it, the JS side (camera.js)
// takes the image and then dispatches the public event above. It takes two steps because event
// payloads cross the bridge as JSON and can't carry an image
static NSString* const kNacreCameraPickedInternalEvent = @"@imagepicked";

// The camera UI's delegate. Installed at construction and kept installed:
//
// The header says: The picker does not dismiss itself; the client dismisses it in
// these callbacks. So both methods are implemented, and whether to dismiss is decided by the JS
// listener: that is "what the app does", not for the native layer to decide.
//
// UINavigationControllerDelegate is in the protocol list because the property's type requires it
// (UIImagePickerController inherits from UINavigationController, and delegate is the same slot);
// none of the navigation methods are implemented
@interface NacreImagePickerDelegate
    : NSObject <UINavigationControllerDelegate, UIImagePickerControllerDelegate>
/// Results taken but not yet fetched by JS: number -> the info dictionary the system gave
/// (containing UIImage). Events reach JS one turn later, and the image is held here meanwhile;
/// deleted once JS fetches it
@property(nonatomic, strong) NSMutableDictionary<NSNumber*, NSDictionary*>* pending;
@property(nonatomic) NSInteger lastToken;
@end

@implementation NacreImagePickerDelegate

- (instancetype)init {
  if ((self = [super init])) _pending = [NSMutableDictionary dictionary];
  return self;
}

- (void)imagePickerController:(UIImagePickerController*)picker
    didFinishPickingMediaWithInfo:(NSDictionary<UIImagePickerControllerInfoKey, id>*)info {
  NSNumber* token = @(++_lastToken);
  self.pending[token] = info ?: @{};
  // The crop rect is numbers and goes with the event directly; the image stays in pending until JS
  // fetches it.
  // Without allowsEditing, info has no such entry
  id crop = NSNull.null;
  NSValue* boxed = info[UIImagePickerControllerCropRect];
  if ([boxed isKindOfClass:NSValue.class]) {
    const CGRect rect = boxed.CGRectValue;
    if (isfinite(rect.origin.x) && isfinite(rect.origin.y) && isfinite(rect.size.width) &&
        isfinite(rect.size.height)) {
      crop = @{
        @"x": @(rect.origin.x),
        @"y": @(rect.origin.y),
        @"width": @(rect.size.width),
        @"height": @(rect.size.height),
      };
    }
  }
  NSData* data = [NSJSONSerialization dataWithJSONObject:@{@"token": token, @"cropRect": crop}
                                                 options:0
                                                   error:nil];
  NSString* json = data != nil ? [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding]
                               : nil;
  nacre_bridge::NacreEmitEventWithJSON(picker, "UIImagePickerController",
                                       kNacreCameraPickedInternalEvent, json);
}

- (void)imagePickerControllerDidCancel:(UIImagePickerController*)picker {
  nacre_bridge::NacreEmitEvent(picker, "UIImagePickerController", kNacreCameraCancelEvent);
}

@end

namespace nacre_bridge {

// All three values are listed, because reading sourceType and asking isSourceTypeAvailable are
// both facts: for a newly created camera UI, the system's default source is photoLibrary.
// **Writing** accepts only camera; see WriteCameraProperty
NACRE_ENUM_MAP(ImagePickerSourceType, UIImagePickerControllerSourceType,
               @"photoLibrary": @(UIImagePickerControllerSourceTypePhotoLibrary),
               @"camera": @(UIImagePickerControllerSourceTypeCamera),
               @"savedPhotosAlbum": @(UIImagePickerControllerSourceTypeSavedPhotosAlbum))

NACRE_ENUM_MAP(ImagePickerCameraDevice, UIImagePickerControllerCameraDevice,
               @"rear": @(UIImagePickerControllerCameraDeviceRear),
               @"front": @(UIImagePickerControllerCameraDeviceFront))

NACRE_ENUM_MAP(ImagePickerCameraFlashMode, UIImagePickerControllerCameraFlashMode,
               @"off": @(UIImagePickerControllerCameraFlashModeOff),
               @"auto": @(UIImagePickerControllerCameraFlashModeAuto),
               @"on": @(UIImagePickerControllerCameraFlashModeOn))

static NSString* CameraEventNames(void) {
  return [NSString stringWithFormat:@"%@ / %@", kNacreCameraCancelEvent, kNacreCameraFinishEvent];
}

// The four page appear / disappear events (the core's appearance domain). These four names are
// passed through to it
static BOOL IsAppearanceEventName(NSString* type) {
  return [@[@"beforeappear", @"appear", @"beforedisappear", @"disappear"]
      containsObject:type];
}

// A boolean from JS. Conversion was done on the JS side (toBoolean); this only validates: it
// crosses the bridge as JSON, true / false decode to those two singletons, and anything else
// isn't a boolean
static bool BoolFromJS(id value, NSString* what, BOOL* out, std::string* error) {
  if (value == (__bridge id)kCFBooleanTrue) {
    *out = YES;
    return true;
  }
  if (value == (__bridge id)kCFBooleanFalse) {
    *out = NO;
    return true;
  }
  *error = [NSString stringWithFormat:@"%@ must be a boolean", what].UTF8String;
  return false;
}

// The system threw an ObjC exception while reading or writing a property. The core's entry point
// has a safety net, but the read channel has no error outlet (after the safety net JS gets an
// empty value); and which hardware states make these properties throw hasn't been fully
// measured: in the simulator the camera source is available but there isn't a single camera. So
// catch it right here and turn it into an error carrying the system's own message
static NSString* SystemRefusal(NSString* key, NSException* e) {
  return [NSString stringWithFormat:@"%@: the system refused (%@: %@)", key, e.name,
                                    e.reason ?: @"no reason given"];
}

static std::string CameraOnlyError(NSString* key) {
  return [NSString stringWithFormat:
                       @"%@ is only available when sourceType is \"camera\"; set sourceType first",
                       key]
      .UTF8String;
}

// ---- Class methods: what this device can do ----
static bool CameraClassCall(const std::string& className, NSString* sel, const NacreArgs& args,
                            std::string* out, std::string* error) {
  if (className != "UIImagePickerController") return false;
  if ([sel isEqualToString:@"isSourceTypeAvailable:"]) {
    UIImagePickerControllerSourceType type;
    if (!ImagePickerSourceTypeFromName(args.value(0), &type)) {
      *error = EnumError(@"isSourceTypeAvailable", args.value(0),
                         NamesForImagePickerSourceType());
      return true;
    }
    *out = [UIImagePickerController isSourceTypeAvailable:type] ? "true" : "false";
    return true;
  }
  if ([sel isEqualToString:@"isCameraDeviceAvailable:"]) {
    UIImagePickerControllerCameraDevice device;
    if (!ImagePickerCameraDeviceFromName(args.value(0), &device)) {
      *error = EnumError(@"isCameraDeviceAvailable", args.value(0),
                         NamesForImagePickerCameraDevice());
      return true;
    }
    *out = [UIImagePickerController isCameraDeviceAvailable:device] ? "true" : "false";
    return true;
  }
  if ([sel isEqualToString:@"isFlashAvailableForCameraDevice:"]) {
    UIImagePickerControllerCameraDevice device;
    if (!ImagePickerCameraDeviceFromName(args.value(0), &device)) {
      *error = EnumError(@"isFlashAvailableForCameraDevice", args.value(0),
                         NamesForImagePickerCameraDevice());
      return true;
    }
    *out = [UIImagePickerController isFlashAvailableForCameraDevice:device] ? "true" : "false";
    return true;
  }
  return false;
}

// ---- Construction ----
// = [[UIImagePickerController alloc] init]. Independent of hardware, it can be created on any
// device: the source is then the system default photoLibrary, and it becomes the camera UI only
// after switching to the camera
static bool CameraConstruct(const std::string& className, const NacreArgs& args,
                            nacre::NativeObjectRef* out, std::string* error) {
  if (className != "UIImagePickerController") return false;
  UIImagePickerController* picker = [[UIImagePickerController alloc] init];
  NacreImagePickerDelegate* hop = [NacreImagePickerDelegate new];
  objc_setAssociatedObject(picker, kNacreImagePickerDelegateKey, hop,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  picker.delegate = hop;
  *out = {NacreKeep(picker), className};
  return true;
}

// ---- Properties ----
// cameraDevice and cameraFlashMode mean something only when the source is the camera (the header:
// camera additions available only if sourceType is …Camera). The read channel has no error
// outlet, so the return value carries it and the JS side throws accordingly: null when the source
// isn't the camera; { error } when the system threw
static id ReadCameraProperty(id object, NSString* key) {
  if (![object isKindOfClass:UIImagePickerController.class]) return nil;
  UIImagePickerController* picker = (UIImagePickerController*)object;
  if ([key isEqualToString:@"sourceType"]) {
    return NameForImagePickerSourceType(picker.sourceType) ?: NSNull.null;
  }
  if ([key isEqualToString:@"allowsEditing"]) return @(picker.allowsEditing);
  const BOOL isCamera = picker.sourceType == UIImagePickerControllerSourceTypeCamera;
  if ([key isEqualToString:@"cameraDevice"]) {
    if (!isCamera) return NSNull.null;
    @try {
      return NameForImagePickerCameraDevice(picker.cameraDevice) ?: NSNull.null;
    } @catch (NSException* e) {
      return @{@"error": SystemRefusal(key, e)};
    }
  }
  if ([key isEqualToString:@"cameraFlashMode"]) {
    if (!isCamera) return NSNull.null;
    @try {
      return NameForImagePickerCameraFlashMode(picker.cameraFlashMode) ?: NSNull.null;
    } @catch (NSException* e) {
      return @{@"error": SystemRefusal(key, e)};
    }
  }
  return nil;
}

static BOOL WriteCameraProperty(id object, NSString* key, id value, std::string* error) {
  if (![object isKindOfClass:UIImagePickerController.class]) return NO;
  UIImagePickerController* picker = (UIImagePickerController*)object;
  if ([key isEqualToString:@"sourceType"]) {
    UIImagePickerControllerSourceType type;
    // Only camera can be written, so that's the only one listed on a wrong write
    if (!ImagePickerSourceTypeFromName(value, &type)) {
      *error = EnumError(key, value, @"camera");
      return YES;
    }
    // The other two pick from the photo library. That's another package's job; the system has also
    // marked these two values as deprecated (the header: Will be removed in a future release, use
    // PHPicker)
    if (type != UIImagePickerControllerSourceTypeCamera) {
      *error = [NSString stringWithFormat:
                             @"sourceType \"%@\" is not supported: @nacrejs/camera only takes "
                             @"photos with the camera (sourceType \"camera\"). Picking from the "
                             @"photo library is a separate package, @nacrejs/photos",
                             value]
                   .UTF8String;
      return YES;
    }
    // When the source is unavailable the system throws NSInvalidArgumentException on this line
    // (according to Apple's documentation, not measured: in the simulator the camera source is
    // available even though there isn't a single camera). Check first and give a message that
    // explains the reason; if the system still throws after the check, catch it right here
    if (![UIImagePickerController isSourceTypeAvailable:type]) {
      *error = "sourceType \"camera\" is not available on this device. Check "
               "UIImagePickerController.isSourceTypeAvailable(\"camera\") first";
      return YES;
    }
    @try {
      picker.sourceType = type;
    } @catch (NSException* e) {
      *error = SystemRefusal(key, e).UTF8String;
    }
    return YES;
  }
  if ([key isEqualToString:@"allowsEditing"]) {
    BOOL allows = NO;
    if (BoolFromJS(value, key, &allows, error)) picker.allowsEditing = allows;
    return YES;
  }
  if ([key isEqualToString:@"cameraDevice"]) {
    if (picker.sourceType != UIImagePickerControllerSourceTypeCamera) {
      *error = CameraOnlyError(key);
      return YES;
    }
    UIImagePickerControllerCameraDevice device;
    if (!ImagePickerCameraDeviceFromName(value, &device)) {
      *error = EnumError(key, value, NamesForImagePickerCameraDevice());
      return YES;
    }
    if (![UIImagePickerController isCameraDeviceAvailable:device]) {
      *error = [NSString stringWithFormat:
                             @"cameraDevice \"%@\" is not available on this device. Check "
                             @"UIImagePickerController.isCameraDeviceAvailable(\"%@\") first",
                             value, value]
                   .UTF8String;
      return YES;
    }
    @try {
      picker.cameraDevice = device;
    } @catch (NSException* e) {
      *error = SystemRefusal(key, e).UTF8String;
    }
    return YES;
  }
  if ([key isEqualToString:@"cameraFlashMode"]) {
    if (picker.sourceType != UIImagePickerControllerSourceTypeCamera) {
      *error = CameraOnlyError(key);
      return YES;
    }
    UIImagePickerControllerCameraFlashMode mode;
    if (!ImagePickerCameraFlashModeFromName(value, &mode)) {
      *error = EnumError(key, value, NamesForImagePickerCameraFlashMode());
      return YES;
    }
    @try {
      picker.cameraFlashMode = mode;
    } @catch (NSException* e) {
      *error = SystemRefusal(key, e).UTF8String;
    }
    return YES;
  }
  return NO;
}

// ---- Two methods for the runtime's own use: JS fetches the photo taken ----
//
// After a photo is taken, the image stays in the delegate object's pending (see above), and the
// event carries only a number. On receiving the internal event, the JS side fetches by number:
// the original and the edited image once each, then deletes the entry.
static NSDictionary* PendingResult(id object, id token) {
  if (![token isKindOfClass:NSNumber.class]) return nil;
  NacreImagePickerDelegate* hop = objc_getAssociatedObject(object, kNacreImagePickerDelegateKey);
  return hop.pending[(NSNumber*)token];
}

// [number, 'original' | 'edited'] -> UIImage, or null if none
static bool CameraCallObject(id object, NSString* sel, const NacreArgs& args,
                             nacre::NativeObjectRef* out, std::string* error) {
  if (![object isKindOfClass:UIImagePickerController.class]) return false;
  if ([sel isEqualToString:@"nacre:takeImage:"]) {
    NSDictionary* info = PendingResult(object, args.value(0));
    id which = args.value(1);
    id image = nil;
    if ([which isEqual:@"original"]) image = info[UIImagePickerControllerOriginalImage];
    if ([which isEqual:@"edited"]) image = info[UIImagePickerControllerEditedImage];
    if (![image isKindOfClass:UIImage.class]) image = nil;
    *out = {NacreKeep(image), "UIImage"};
    return true;
  }
  return false;
}

// [number]: this entry has been fetched; release its two images
static bool CameraCallMethod(id object, NSString* sel, const NacreArgs& args, std::string* out,
                             std::string* error) {
  if (![object isKindOfClass:UIImagePickerController.class]) return false;
  if ([sel isEqualToString:@"nacre:dropResult:"]) {
    *out = "null";
    id token = args.value(0);
    if ([token isKindOfClass:NSNumber.class]) {
      NacreImagePickerDelegate* hop =
          objc_getAssociatedObject(object, kNacreImagePickerDelegateKey);
      [hop.pending removeObjectForKey:(NSNumber*)token];
    }
    return true;
  }
  return false;
}

// ---- Subscriptions ----
//
// Subscriptions on the camera UI are **all claimed here**; only the four page appear / disappear
// names fall through to the core. The reason is that in ObjC it is a subclass of
// UINavigationController, and the core recognizes it by its native class:
//
//   - The core would handle navigation events (beforeshow / show) by setting nav.delegate to its
//     own object. But the camera UI's delegate is the same slot as the navigation one, so that
//     write would push out the delegate installed above, and photos taken and cancellations
//     would no longer reach JS. So these two names are rejected here
//   - The core handles the three modal events (beforedismiss / dismiss / dismissattempt) and the
//     runtime's own @dismissed subscription by attaching a delegate to this page's
//     presentationController. System pages don't necessarily allow touching this delegate (alerts
//     don't: touching it throws); whether the camera UI allows it hasn't been measured.
//     So it isn't touched: @dismissed is claimed and does nothing, and those three names are
//     rejected.
//     Not needing them makes sense too: the system never dismisses the camera UI by itself (see
//     the delegate's comment above); it is dismissed only by JS's dismissViewController(), and on
//     that path the core itself releases the "presenter holds it" edge according to the native
//     truth
static NacreSubscribed CameraSetSubscription(id object, NSString* type, BOOL on, std::string* error) {
  if (![object isKindOfClass:UIImagePickerController.class]) return false;
  // The delegate was installed at construction and is always sending; there's nothing to switch
  // here
  if ([type isEqualToString:kNacreCameraFinishEvent] ||
      [type isEqualToString:kNacreCameraCancelEvent]) {
    return true;
  }
  if ([type isEqualToString:@"@dismissed"]) return true;
  if (IsAppearanceEventName(type)) return false;
  return NacreSubscribed::UnknownEvent;
}

}  // namespace nacre_bridge

// ---- Registration ----
//
// +load is called automatically when the class is loaded: it is always reached once the framework
// is embedded in the app, with no code needed in the host. It sits at the end of the file because
// it takes the addresses of the functions above
@interface NacreCameraRegistration : NSObject
@end

@implementation NacreCameraRegistration
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "camera";
  d.classes = {UIImagePickerController.class};
  d.read = nacre_bridge::ReadCameraProperty;
  d.write = nacre_bridge::WriteCameraProperty;
  d.call = nacre_bridge::CameraCallMethod;
  d.callObject = nacre_bridge::CameraCallObject;
  d.construct = nacre_bridge::CameraConstruct;
  d.classCall = nacre_bridge::CameraClassCall;
  d.subscribe = nacre_bridge::CameraSetSubscription;
  nacre_bridge::NacreRegisterDomain(d);
  // The JS half (the UIImagePickerController class) is under this framework's own
  // Builtin/parts/
  nacre_bridge::NacreRegisterBuiltinParts(self);
}
@end
