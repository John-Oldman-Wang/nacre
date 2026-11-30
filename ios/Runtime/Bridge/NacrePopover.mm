// Where a popover comes from: UIPopoverPresentationController (the configuration of a popover
// presentation), and popoverPresentationController on UIViewController.
//
// One domain per file, each entry point returns whether it claims the call. This domain is
// **registered** (the +load at the end of the file); the core does not know about it, so every
// function is static.
//
// From iOS 26 on, action sheets and the share sheet on iPhone are popover presentations: with a
// source they attach next to it, without one they appear in the middle of the screen. For JS to say
// "pop up from here", it must be able to get this object and write its source.
//
// The system creates this object: when a page's modalPresentationStyle is popover, it is created
// the first time popoverPresentationController is read (in Apple's documentation's words); with
// other styles it reads nil. Action sheets and the share sheet have the popover style as soon as
// they are created.
//
// The delegate (three callbacks), arrowDirection, adaptiveSheetPresentationController,
// popoverBackgroundViewClass and barButtonItem are not bound.

#import "NacreBridge.h"

namespace nacre_bridge {

// Which directions the arrow may point. A bitmask, a string array on the JS side.
// No any: it is the four bits ORed together, not a fifth bit; listing all four is the same thing.
// No unknown: it is a reading meaning "not presented yet, not known", not a direction that can be
// written
NACRE_MASK_MAP(PopoverArrowDirection, UIPopoverArrowDirection,
               @"up": @(UIPopoverArrowDirectionUp),
               @"down": @(UIPopoverArrowDirectionDown),
               @"left": @(UIPopoverArrowDirectionLeft),
               @"right": @(UIPopoverArrowDirectionRight))

// The four kinds of thing sourceItem accepts (the four iOS conformers of the
// UIPopoverPresentationControllerSourceItem protocol). When read back, JS gets a class name by what
// it actually is: if JS already has a wrapper, the existing wrapper is used, so this is only a
// fallback
static const char* SourceItemClassName(id item) {
  if ([item isKindOfClass:UIBarButtonItem.class]) return "UIBarButtonItem";
  if ([item isKindOfClass:UITabBarItem.class]) return "UITabBarItem";
  if ([item isKindOfClass:UILayoutGuide.class]) return "UILayoutGuide";
  return "UIView";
}

static BOOL IsSourceItem(id item) {
  return [item isKindOfClass:UIBarButtonItem.class] || [item isKindOfClass:UITabBarItem.class] ||
         [item isKindOfClass:UIView.class] || [item isKindOfClass:UILayoutGuide.class];
}

// ---- Properties ----
static id ReadPopoverProperty(id object, NSString* key) {
  if (![object isKindOfClass:UIPopoverPresentationController.class]) return nil;
  UIPopoverPresentationController* popover = (UIPopoverPresentationController*)object;
  // CGRectNull is the default: it points at the whole sourceView and follows its size. null on the
  // JS side
  if ([key isEqualToString:@"sourceRect"]) {
    CGRect rect = popover.sourceRect;
    return CGRectIsNull(rect) ? NSNull.null : RectToJSON(rect);
  }
  if ([key isEqualToString:@"permittedArrowDirections"]) {
    return NamesInPopoverArrowDirection(popover.permittedArrowDirections);
  }
  if ([key isEqualToString:@"canOverlapSourceViewRect"]) {
    return @(popover.canOverlapSourceViewRect);
  }
  if ([key isEqualToString:@"popoverLayoutMargins"]) {
    return InsetsToJSON(popover.popoverLayoutMargins);
  }
  return nil;
}

static BOOL WritePopoverProperty(id object, NSString* key, id value, std::string* error) {
  if (![object isKindOfClass:UIPopoverPresentationController.class]) return NO;
  UIPopoverPresentationController* popover = (UIPopoverPresentationController*)object;
  if ([key isEqualToString:@"sourceRect"]) {
    // Whether all fields are present and finite was checked by structArg on the JS side; only the
    // shape is checked here
    if (value == nil || value == NSNull.null) {
      popover.sourceRect = CGRectNull;
    } else if ([value isKindOfClass:NSDictionary.class]) {
      popover.sourceRect = JSONToRect(value);
    } else {
      *error = "sourceRect needs a CGRect or null";
    }
    return YES;
  }
  if ([key isEqualToString:@"permittedArrowDirections"]) {
    UIPopoverArrowDirection directions;
    id bad = nil;
    if (!PopoverArrowDirectionFromNames(value, &directions, &bad)) {
      if (bad != nil) {
        *error = EnumError(key, bad, NamesForPopoverArrowDirection());
      } else {
        *error = "permittedArrowDirections must be an array of direction names";
      }
      return YES;
    }
    // Measured: the system does not reject 0 (an empty array); the popover is presented with no
    // arrow, covering the source
    popover.permittedArrowDirections = directions;
    return YES;
  }
  if ([key isEqualToString:@"canOverlapSourceViewRect"]) {
    popover.canOverlapSourceViewRect = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"popoverLayoutMargins"]) {
    if (![value isKindOfClass:NSDictionary.class]) {
      *error = "popoverLayoutMargins needs a UIEdgeInsets";
      return YES;
    }
    popover.popoverLayoutMargins = JSONToInsets(value);
    return YES;
  }
  return NO;
}

static nacre::NativeObjectRef ReadPopoverObjectProperty(id object, const std::string& name) {
  if ([object isKindOfClass:UIPopoverPresentationController.class]) {
    UIPopoverPresentationController* popover = (UIPopoverPresentationController*)object;
    // Measured: on iPhone the share sheet only accepts buttons in the navigation bar and views
    // touching the bottom edge of the screen; any other source written in is discarded by the
    // system on the spot and reads back nil. This reads the native value as it is, rather than
    // remembering it on the system's behalf
    if (name == "sourceView") return {NacreKeep(popover.sourceView), "UIView"};
    if (name == "sourceItem") {
      id item = popover.sourceItem;
      return {NacreKeep(item), item != nil ? SourceItemClassName(item) : "UIView"};
    }
    if (name == "backgroundColor") return {NacreKeep(popover.backgroundColor), "UIColor"};
    return {};
  }
  if ([object isKindOfClass:UIViewController.class]) {
    // Created by the system on first read (if the style is popover). Two reads give the same object
    // (measured)
    if (name == "popoverPresentationController") {
      return {NacreKeep(((UIViewController*)object).popoverPresentationController),
              "UIPopoverPresentationController"};
    }
    return {};
  }
  return {};
}

static bool WritePopoverObjectProperty(id object, const std::string& name, id value,
                                       std::string* error) {
  if (![object isKindOfClass:UIPopoverPresentationController.class]) return false;
  UIPopoverPresentationController* popover = (UIPopoverPresentationController*)object;
  if (name == "sourceView") {
    if (value != nil && ![value isKindOfClass:UIView.class]) {
      ObjectTypeError(name, "UIView", true, error);
      return true;
    }
    popover.sourceView = (UIView*)value;
    return true;
  }
  if (name == "sourceItem") {
    if (value != nil && !IsSourceItem(value)) {
      *error = "sourceItem needs a UIBarButtonItem, UITabBarItem, UIView, UILayoutGuide or null";
      return true;
    }
    popover.sourceItem = (id<UIPopoverPresentationControllerSourceItem>)value;
    return true;
  }
  if (name == "backgroundColor") {
    if (value != nil && ![value isKindOfClass:UIColor.class]) {
      ObjectTypeError(name, "UIColor", true, error);
      return true;
    }
    popover.backgroundColor = (UIColor*)value;
    return true;
  }
  return false;
}

static void ReadPopoverObjectArray(id object, const std::string& name,
                                   std::vector<nacre::NativeObjectRef>& refs) {
  if (![object isKindOfClass:UIPopoverPresentationController.class]) return;
  if (name == "passthroughViews") {
    // nil when never set, read as an empty array: nil and an empty array mean the same thing to the
    // system
    for (UIView* view in ((UIPopoverPresentationController*)object).passthroughViews) {
      refs.push_back({NacreKeep(view), "UIView"});
    }
  }
}

static bool WritePopoverObjectArray(id object, const std::string& name,
                                    const std::vector<void*>& values, std::string* error) {
  if (![object isKindOfClass:UIPopoverPresentationController.class]) return false;
  if (name == "passthroughViews") {
    NSMutableArray<UIView*>* views = [NSMutableArray array];
    for (void* ptr : values) {
      id view = (__bridge id)ptr;
      if (![view isKindOfClass:UIView.class]) {
        *error = "passthroughViews needs an array of UIView";
        return true;
      }
      [views addObject:view];
    }
    ((UIPopoverPresentationController*)object).passthroughViews = views.count > 0 ? views : nil;
    return true;
  }
  return false;
}

}  // namespace nacre_bridge

// ---- Registration ----
@interface NacrePopoverDomain : NSObject
@end
@implementation NacrePopoverDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "popover";
  // UIViewController is listed for its popoverPresentationController
  d.classes = {UIPopoverPresentationController.class, UIViewController.class};
  d.read = nacre_bridge::ReadPopoverProperty;
  d.write = nacre_bridge::WritePopoverProperty;
  d.readObject = nacre_bridge::ReadPopoverObjectProperty;
  d.writeObject = nacre_bridge::WritePopoverObjectProperty;
  d.readObjectArray = nacre_bridge::ReadPopoverObjectArray;
  d.writeObjectArray = nacre_bridge::WritePopoverObjectArray;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
