// The navigation domain's method branches on **every channel**.
//
// One domain per file, holding its branches on every channel: the real unit of change is "add a
// method to navigation", which often touches several channels at once, and splitting by domain
// keeps that within one file.
//
// Every entry point returns whether it claims the call rather than "falling through within one
// function", so splitting later is a pure move with no new return convention.
#import "NacreBridge.h"

namespace nacre_bridge {

bool NavCallVoidMethod(id object, const std::string& name) {
  if (![object isKindOfClass:UIWindow.class]) return false;
  UIWindow* window = (UIWindow*)object;
  if (name == "makeKeyAndVisible") {
    [window makeKeyAndVisible];
    return true;
  }
  if (name == "makeKeyWindow") {
    [window makeKeyWindow];
    return true;
  }
  return false;
}

bool NavCallMethod(id object, NSString* sel, const NacreArgs& args,
                   std::string* out, std::string* error) {
  if (![object isKindOfClass:UINavigationController.class]) return false;
  UINavigationController* nav = (UINavigationController*)object;
  auto vcArg = [&](size_t i) -> UIViewController* {
    id v = args.object(i);
    return [v isKindOfClass:UIViewController.class] ? (UIViewController*)v : nil;
  };
  BOOL animated = NACRE_BOOL(args.value(1), sel);

  if ([sel isEqualToString:@"pushViewController:animated:"]) {
    UIViewController* vc = vcArg(0);
    if (vc == nil) {
      *error = "pushViewController: expects a UIViewController";
      *out = "null";
      return true;
    }
    // UIKit throws ObjC exceptions for "inconsistent hierarchy", most typically when a view
    // controller that is currently a window's root is pushed in here
    // (UIViewControllerHierarchyInconsistency). Uncaught, the whole app dies, and the mistake is
    // the caller's: the same criterion as activating constraints
    @try {
      [nav pushViewController:vc animated:animated];
    } @catch (NSException* e) {
      *error = [NSString stringWithFormat:@"pushViewController: %@", e.reason].UTF8String;
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"setNavigationBarHidden:animated:"]) {
    [nav setNavigationBarHidden:NACRE_BOOL(args.value(0), sel) animated:animated];
    *out = "null";
    return true;
  }
  return false;
}

// ---- Parent and child controllers ----
//
// Take a page argument that may be null. If it is neither a page nor null, fill in an error rather
// than swallowing it as nil
static bool optionalControllerArg(const NacreArgs& args, size_t i, const char* what,
                                  UIViewController* __strong* out, std::string* error) {
  id given = args.object(i);
  id raw = args.value(i);
  if ([given isKindOfClass:UIViewController.class]) {
    *out = (UIViewController*)given;
    return true;
  }
  if (given == nil && (raw == nil || raw == NSNull.null)) {
    *out = nil;
    return true;
  }
  ObjectTypeError(what, "UIViewController", true, error);
  return false;
}

bool ContainerCallMethod(id object, NSString* sel, const NacreArgs& args,
                         std::string* out, std::string* error) {
  if (![object isKindOfClass:UIViewController.class]) return false;
  UIViewController* vc = (UIViewController*)object;

  if ([vc isKindOfClass:UITabBarController.class] &&
      [sel isEqualToString:@"setTabBarHidden:animated:"]) {
    [(UITabBarController*)vc setTabBarHidden:NACRE_BOOL(args.value(0), sel)
                                    animated:NACRE_BOOL(args.value(1), @"animated")];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"addChildViewController:"]) {
    id child = args.object(0);
    if (![child isKindOfClass:UIViewController.class]) {
      ObjectTypeError("addChildViewController", "UIViewController", false, error);
      *out = "null";
      return true;
    }
    // The parent/child relation must not form a cycle: neither the controller itself nor any of its
    // ancestors may be added as its child. UIKit does not check this and adds it anyway, after
    // which any call that walks up the parent chain (reading navigationController, for example)
    // recurses forever; measured, it crashes with a stack overflow rather than a catchable ObjC
    // exception. So it is stopped here
    for (UIViewController* up = vc; up != nil; up = up.parentViewController) {
      if (up == child) {
        *error = "addChildViewController: a view controller cannot be added as a child "
                 "of itself or of one of its own descendants";
        *out = "null";
        return true;
      }
    }
    [vc addChildViewController:(UIViewController*)child];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"removeFromParentViewController"]) {
    [vc removeFromParentViewController];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"willMoveToParentViewController:"]) {
    UIViewController* parent = nil;
    if (optionalControllerArg(args, 0, "willMoveToParentViewController", &parent, error)) {
      [vc willMoveToParentViewController:parent];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"didMoveToParentViewController:"]) {
    UIViewController* parent = nil;
    if (optionalControllerArg(args, 0, "didMoveToParentViewController", &parent, error)) {
      [vc didMoveToParentViewController:parent];
    }
    *out = "null";
    return true;
  }
  return false;
}

bool NavCallObjectMethod(id object, const std::string& name, const NacreArgs& args,
                         nacre::NativeObjectRef* out, std::string* error) {
  if (![object isKindOfClass:UINavigationController.class]) return false;
  if (name != "popViewControllerAnimated:") return false;
  UINavigationController* nav = (UINavigationController*)object;
  BOOL animated = NACRE_BOOL(args.value(0), @"animated");
  // The bottom of the stack cannot be popped; returns nil. "No match" and "you asked wrong" must be
  // kept apart, so error is not filled in here
  *out = {NacreKeep([nav popViewControllerAnimated:animated]), "UIViewController"};
  return true;
}

bool NavCallObjectArrayMethod(id object, const std::string& name, const NacreArgs& args,
                              std::vector<nacre::NativeObjectRef>* out,
                              std::string* error) {
  // Replacing a tab bar controller's whole set. It shares the name with navigation, so it is split
  // by class first. It returns nothing; it uses this channel only because the argument is a set of
  // objects
  if ([object isKindOfClass:UITabBarController.class] &&
      name == "setViewControllers:animated:") {
    NSMutableArray<UIViewController*>* list = [NSMutableArray array];
    const size_t count = args.ptrs ? args.ptrs->size() : 0;
    for (size_t i = 0; i + 1 < count; i++) {
      id vc = args.object(i);
      if (![vc isKindOfClass:UIViewController.class]) {
        *error = "setViewControllers only accepts UIViewController";
        return true;
      }
      [list addObject:vc];
    }
    [(UITabBarController*)object
        setViewControllers:list
                  animated:NACRE_BOOL(args.value(count == 0 ? 0 : count - 1), @"animated")];
    return true;
  }
  if (![object isKindOfClass:UINavigationController.class]) return false;
  UINavigationController* nav = (UINavigationController*)object;
  NSArray<UIViewController*>* popped = nil;

  if (name == "popToViewController:animated:") {
    id vc = args.object(0);
    if (![vc isKindOfClass:UIViewController.class]) {
      *error = "popToViewController: expects a UIViewController";
      return true;
    }
    popped = [nav popToViewController:vc animated:NACRE_BOOL(args.value(1), @"animated")];
  } else if (name == "popToRootViewControllerAnimated:") {
    popped = [nav popToRootViewControllerAnimated:NACRE_BOOL(args.value(0), @"animated")];
  } else if (name == "setViewControllers:animated:") {
    // The array arrives as "one handle per argument"; the last argument is animated
    NSMutableArray<UIViewController*>* list = [NSMutableArray array];
    for (void* ptr : *args.ptrs) {
      id vc = (__bridge id)ptr;
      if (vc != nil && ![vc isKindOfClass:UIViewController.class]) {
        *error = "setViewControllers: only accepts UIViewController";
        return true;
      }
      if (vc != nil) [list addObject:vc];
    }
    BOOL animated = NO;
    if (args.values.count > 0) animated = NACRE_BOOL(args.values.lastObject, @"animated");
    @try {
      [nav setViewControllers:list animated:animated];
    } @catch (NSException* e) {
      *error = [NSString stringWithFormat:@"setViewControllers: %@", e.reason].UTF8String;
    }
    return true;
  } else {
    return false;
  }

  for (UIViewController* vc in popped) {
    out->push_back({NacreKeep(vc), "UIViewController"});
  }
  return true;
}

}  // namespace nacre_bridge
