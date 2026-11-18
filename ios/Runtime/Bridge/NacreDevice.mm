// UIDevice: static information about this device.
//
// One domain per file. For now only the values that never change are read; battery, device
// orientation and proximity all come with change notifications, and each needs read, write and
// notification done together, so they are not part of this step.

#import "NacreBridge.h"

namespace nacre_bridge {

// No aliases other than unspecified, but the values are not contiguous (mac = 5, vision = 6), so
// this table, like other enums, can only live in the native layer
NACRE_ENUM_MAP(UserInterfaceIdiom, UIUserInterfaceIdiom,
               @"unspecified": @(UIUserInterfaceIdiomUnspecified),
               @"phone": @(UIUserInterfaceIdiomPhone),
               @"pad": @(UIUserInterfaceIdiomPad),
               @"tv": @(UIUserInterfaceIdiomTV),
               @"carPlay": @(UIUserInterfaceIdiomCarPlay),
               @"mac": @(UIUserInterfaceIdiomMac),
               @"vision": @(UIUserInterfaceIdiomVision))

// Class-level singleton: UIDevice.currentDevice
nacre::NativeObjectRef DeviceClassObject(const std::string& className,
                                         const std::string& name) {
  if (className == "UIDevice" && name == "currentDevice") {
    return {NacreKeep(UIDevice.currentDevice), "UIDevice"};
  }
  return {};
}

id ReadDeviceProperty(id object, NSString* key) {
  if (![object isKindOfClass:UIDevice.class]) return nil;
  UIDevice* device = (UIDevice*)object;
  if ([key isEqualToString:@"name"]) return device.name;
  if ([key isEqualToString:@"model"]) return device.model;
  if ([key isEqualToString:@"localizedModel"]) return device.localizedModel;
  if ([key isEqualToString:@"systemName"]) return device.systemName;
  if ([key isEqualToString:@"systemVersion"]) return device.systemVersion;
  if ([key isEqualToString:@"userInterfaceIdiom"]) {
    return NameForUserInterfaceIdiom(device.userInterfaceIdiom);
  }
  if ([key isEqualToString:@"identifierForVendor"]) {
    // NSUUID -> string. The header marks it nullable: it cannot be read before the first unlock
    // after a reboot, and then it gives null (NSNull is JS null across the bridge)
    NSUUID* uuid = device.identifierForVendor;
    return uuid != nil ? (id)uuid.UUIDString : (id)NSNull.null;
  }
  return nil;
}

}  // namespace nacre_bridge
