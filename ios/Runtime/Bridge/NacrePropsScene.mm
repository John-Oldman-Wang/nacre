// Scenes and windows. UIScene, UIWindowScene, UISceneSession, UIWindow, UIViewController.
//
// Property dispatch is split by capability domain; this file holds only this domain. The calling
// order is in NacreProperties.mm.

#import "NacreBridge.h"

namespace nacre_bridge {

// Which class a page should be wrapped as on the JS side. Not needed when a wrapper already exists
// (it is found by pointer); only decides the type the first time a wrapper is built
static const char* ControllerClassName(UIViewController* vc) {
  if ([vc isKindOfClass:UINavigationController.class]) return "UINavigationController";
  if ([vc isKindOfClass:UITabBarController.class]) return "UITabBarController";
  return "UIViewController";
}

id ReadSceneProperty(id object, NSString* key) {
  id value = nil;
  if ([object isKindOfClass:UITabBarController.class]) {
    UITabBarController* tabs = (UITabBarController*)object;
    if ([key isEqualToString:@"selectedIndex"]) {
      // With no selection, or with "More" selected, native gives NSNotFound (NSIntegerMax), which a
      // JS number cannot represent exactly, so it is mapped to -1
      NSUInteger index = tabs.selectedIndex;
      value = index == NSNotFound ? @(-1) : @(index);
    } else if ([key isEqualToString:@"isTabBarHidden"]) {
      value = @(tabs.isTabBarHidden);
    } else if ([key isEqualToString:@"tabBarMinimizeBehavior"]) {
      value = NameForTabBarMinimizeBehavior(tabs.tabBarMinimizeBehavior);
    }
  }
  if ([object isKindOfClass:UINavigationController.class]) {
    UINavigationController* nav = (UINavigationController*)object;
    if ([key isEqualToString:@"isNavigationBarHidden"]) {
      value = @(nav.isNavigationBarHidden);
    } else if ([key isEqualToString:@"@inTransition"]) {
      // For the runtime's own use, not public (starts with @, the same convention as internal
      // events): whether a transition is in progress right now, meaning a push or pop animation is
      // still running or the finger of a back swipe has not been lifted. JS asks this before
      // rebuilding the "navigation stack" ownership edge, see kSyncStack in 17-scene.js
      value = @(nav.transitionCoordinator != nil);
    }
  }
  if ([object isKindOfClass:UINavigationItem.class]) {
    UINavigationItem* item = (UINavigationItem*)object;
    if ([key isEqualToString:@"title"]) {
      value = item.title;
    } else if ([key isEqualToString:@"subtitle"]) {
      value = item.subtitle;
    } else if ([key isEqualToString:@"backButtonTitle"]) {
      value = item.backButtonTitle;
    } else if ([key isEqualToString:@"hidesBackButton"]) {
      value = @(item.hidesBackButton);
    }
  }
  if (value == nil && [object isKindOfClass:UIViewController.class]) {
    UIViewController* vc = (UIViewController*)object;
    if ([key isEqualToString:@"title"]) {
      value = vc.title;
    } else if ([key isEqualToString:@"modalPresentationStyle"]) {
      value = NameForModalPresentationStyle(vc.modalPresentationStyle);
    } else if ([key isEqualToString:@"modalTransitionStyle"]) {
      value = NameForModalTransitionStyle(vc.modalTransitionStyle);
    } else if ([key isEqualToString:@"isModalInPresentation"]) {
      value = @(vc.isModalInPresentation);
    } else if ([key isEqualToString:@"additionalSafeAreaInsets"]) {
      value = InsetsToJSON(vc.additionalSafeAreaInsets);
    }
  }
  if ([object isKindOfClass:UIScene.class]) {
    UIScene* scene = (UIScene*)object;
    if ([key isEqualToString:@"activationState"]) {
      value = SceneActivationName(scene.activationState);
    } else if ([key isEqualToString:@"title"]) {
      value = scene.title;
    } else if ([key isEqualToString:@"subtitle"]) {
      value = scene.subtitle;
    } else if ([key isEqualToString:@"isFullScreen"] &&
               [scene isKindOfClass:UIWindowScene.class]) {
      value = @(((UIWindowScene*)scene).isFullScreen);
    }
  } else if ([object isKindOfClass:UIWindow.class]) {
    UIWindow* window = (UIWindow*)object;
    if ([key isEqualToString:@"windowLevel"]) {
      value = @(window.windowLevel);
    } else if ([key isEqualToString:@"isKeyWindow"]) {
      value = @(window.isKeyWindow);
    } else if ([key isEqualToString:@"canBecomeKeyWindow"]) {
      value = @(window.canBecomeKeyWindow);
    }
  } else if ([object isKindOfClass:UISceneSession.class]) {
    UISceneSession* session = (UISceneSession*)object;
    if ([key isEqualToString:@"role"]) {
      value = session.role;
    } else if ([key isEqualToString:@"persistentIdentifier"]) {
      value = session.persistentIdentifier;
    } else if ([key isEqualToString:@"userInfo"]) {
      value = session.userInfo;
    }
  }
  return value;
}

BOOL WriteSceneProperty(id object, NSString* key, id value,
                      std::string* error) {
  if ([object isKindOfClass:UITabBarController.class]) {
    UITabBarController* tabs = (UITabBarController*)object;
    if ([key isEqualToString:@"selectedIndex"]) {
      NSInteger index = NACRE_INT(value, key);
      NSInteger count = (NSInteger)tabs.viewControllers.count;
      if (index < 0 || index >= count) {
        *error = [NSString stringWithFormat:
                      @"selectedIndex %ld is out of range; there are %ld view controllers",
                      (long)index, (long)count].UTF8String;
        return YES;
      }
      tabs.selectedIndex = (NSUInteger)index;
      return YES;
    }
    if ([key isEqualToString:@"isTabBarHidden"]) {
      tabs.tabBarHidden = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"tabBarMinimizeBehavior"]) {
      UITabBarMinimizeBehavior behavior;
      if (!TabBarMinimizeBehaviorFromName(value, &behavior)) {
        *error = EnumError(@"tabBarMinimizeBehavior", value,
                           NamesForTabBarMinimizeBehavior());
        return YES;
      }
      tabs.tabBarMinimizeBehavior = behavior;
      return YES;
    }
  }
  if ([object isKindOfClass:UINavigationController.class]) {
    if ([key isEqualToString:@"isNavigationBarHidden"]) {
      ((UINavigationController*)object).navigationBarHidden = NACRE_BOOL(value, key);
      return YES;
    }
  }
  if ([object isKindOfClass:UINavigationItem.class]) {
    UINavigationItem* item = (UINavigationItem*)object;
    auto str = [&](id v) -> NSString* {
      return [v isKindOfClass:NSString.class] ? (NSString*)v : nil;
    };
    if ([key isEqualToString:@"title"]) { item.title = str(value); return YES; }
    if ([key isEqualToString:@"subtitle"]) { item.subtitle = str(value); return YES; }
    if ([key isEqualToString:@"backButtonTitle"]) {
      item.backButtonTitle = str(value);
      return YES;
    }
    if ([key isEqualToString:@"hidesBackButton"]) {
      item.hidesBackButton = NACRE_BOOL(value, key);
      return YES;
    }
  }
  if ([object isKindOfClass:UIViewController.class]) {
    UIViewController* vc = (UIViewController*)object;
    if ([key isEqualToString:@"additionalSafeAreaInsets"]) {
      vc.additionalSafeAreaInsets = JSONToInsets(value);
      return YES;
    }
    if ([key isEqualToString:@"modalPresentationStyle"]) {
      UIModalPresentationStyle style;
      if (!ModalPresentationStyleFromName(value, &style)) {
        *error = EnumError(@"modalPresentationStyle", value,
                           NamesForModalPresentationStyle());
        return YES;
      }
      vc.modalPresentationStyle = style;
      return YES;
    }
    if ([key isEqualToString:@"modalTransitionStyle"]) {
      UIModalTransitionStyle style;
      if (!ModalTransitionStyleFromName(value, &style)) {
        *error = EnumError(@"modalTransitionStyle", value,
                           NamesForModalTransitionStyle());
        return YES;
      }
      vc.modalTransitionStyle = style;
      return YES;
    }
    if ([key isEqualToString:@"isModalInPresentation"]) {
      vc.modalInPresentation = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"title"]) {
      // The back button's title defaults to the previous page's title, so this one property is
      // enough to make "back" work
      ((UIViewController*)object).title =
          [value isKindOfClass:NSString.class] ? value : nil;
      return YES;
    }
  }
  // Each branch returns as soon as it is done; "no such property" is filled in once at the end.
  if ([object isKindOfClass:UIScene.class]) {
    UIScene* scene = (UIScene*)object;
    if ([key isEqualToString:@"title"]) {
      scene.title = [value isKindOfClass:NSString.class] ? value : nil;
      return YES;
    }
    if ([key isEqualToString:@"subtitle"]) {
      scene.subtitle = [value isKindOfClass:NSString.class] ? value : @"";
      return YES;
    }
  }

  if ([object isKindOfClass:UIWindow.class]) {
    if ([key isEqualToString:@"windowLevel"]) {
      ((UIWindow*)object).windowLevel = NACRE_NUM(value, key);
      return YES;
    }
  }

  if ([object isKindOfClass:UISceneSession.class]) {
    if ([key isEqualToString:@"userInfo"]) {
      ((UISceneSession*)object).userInfo =
          [value isKindOfClass:NSDictionary.class] ? value : nil;
      return YES;
    }
  }
  return NO;
}

nacre::NativeObjectRef ReadSceneObjectProperty(id object,
                                            const std::string& name) {
  if ([object isKindOfClass:UITabBarController.class]) {
    UITabBarController* tabs = (UITabBarController*)object;
    if (name == "selectedViewController") {
      UIViewController* selected = tabs.selectedViewController;
      return {NacreKeep(selected), ControllerClassName(selected)};
    }
    if (name == "tabBar") return {NacreKeep(tabs.tabBar), "UITabBar"};
  }
  if ([object isKindOfClass:UITabBar.class]) {
    UITabBar* bar = (UITabBar*)object;
    if (name == "tintColor") return {NacreKeep(bar.tintColor), "UIColor"};
    if (name == "unselectedItemTintColor") {
      return {NacreKeep(bar.unselectedItemTintColor), "UIColor"};
    }
  }
  if ([object isKindOfClass:UIViewController.class]) {
    UIViewController* vc = (UIViewController*)object;
    if (name == "tabBarItem") return {NacreKeep(vc.tabBarItem), "UITabBarItem"};
    if (name == "tabBarController") {
      return {NacreKeep(vc.tabBarController), "UITabBarController"};
    }
  }
  if ([object isKindOfClass:UINavigationController.class]) {
    UINavigationController* nav = (UINavigationController*)object;
    if (name == "topViewController") {
      return {NacreKeep(nav.topViewController), "UIViewController"};
    }
    if (name == "visibleViewController") {
      return {NacreKeep(nav.visibleViewController), "UIViewController"};
    }
  }
  // Both are weak back edges on the ObjC side, which the JS side has to turn into strong ones
  if ([object isKindOfClass:UIViewController.class]) {
    UIViewController* vc = (UIViewController*)object;
    if (name == "navigationController") {
      return {NacreKeep(vc.navigationController), "UINavigationController"};
    }
    if (name == "parentViewController") {
      UIViewController* parent = vc.parentViewController;
      return {NacreKeep(parent), ControllerClassName(parent)};
    }
    if (name == "presentedViewController") {
      return {NacreKeep(vc.presentedViewController), "UIViewController"};
    }
    if (name == "presentingViewController") {
      return {NacreKeep(vc.presentingViewController), "UIViewController"};
    }
  }
  if ([object isKindOfClass:UINavigationItem.class] && name == "titleView") {
    return {NacreKeep(((UINavigationItem*)object).titleView), "UIView"};
  }
  // navigationItem is lazily created by the view controller itself; the edge must be recorded the
  // first time JS reads it
  if ([object isKindOfClass:UIViewController.class] && name == "navigationItem") {
    return {NacreKeep(((UIViewController*)object).navigationItem),
            "UINavigationItem"};
  }
  if ([object isKindOfClass:UIScene.class] && name == "session") {
    return {NacreKeep(((UIScene*)object).session), "UISceneSession"};
  }

  if ([object isKindOfClass:UIWindow.class]) {
    UIWindow* window = (UIWindow*)object;
    if (name == "windowScene") return {NacreKeep(window.windowScene), "UIWindowScene"};
    if (name == "rootViewController") {
      return {NacreKeep(window.rootViewController), "UIViewController"};
    }
  }

  if ([object isKindOfClass:UIViewController.class] && name == "view") {
    return {NacreKeep(((UIViewController*)object).view), "UIView"};
  }
  return {};
}

void WriteSceneObjectProperty(id object, const std::string& name, id value,
                              std::string* error) {
  if ([object isKindOfClass:UITabBarController.class] && name == "selectedViewController") {
    UITabBarController* tabs = (UITabBarController*)object;
    // Only one already in viewControllers can be selected. UIKit throws for anything else, so stop
    // it here first with a clear message
    if (![value isKindOfClass:UIViewController.class] ||
        ![tabs.viewControllers containsObject:value]) {
      *error = "selectedViewController must be one of this tab bar controller's viewControllers";
      return;
    }
    tabs.selectedViewController = (UIViewController*)value;
    return;
  }
  if ([object isKindOfClass:UITabBar.class]) {
    UITabBar* bar = (UITabBar*)object;
    if (name == "tintColor") {
      bar.tintColor = NACRE_OBJECT_OR_NIL(value, UIColor, name);
      return;
    }
    if (name == "unselectedItemTintColor") {
      bar.unselectedItemTintColor = NACRE_OBJECT_OR_NIL(value, UIColor, name);
      return;
    }
  }
  if ([object isKindOfClass:UIViewController.class] && name == "tabBarItem") {
    // The header marks it null_resettable: writing nil does not clear it but makes the system build
    // a new one from the page's title
    ((UIViewController*)object).tabBarItem = NACRE_OBJECT_OR_NIL(value, UITabBarItem, name);
    return;
  }
  if ([object isKindOfClass:UINavigationItem.class] && name == "titleView") {
    ((UINavigationItem*)object).titleView =
        NACRE_OBJECT_OR_NIL(value, UIView, name);
    return;
  }
  if ([object isKindOfClass:UIWindow.class]) {
    UIWindow* window = (UIWindow*)object;
    if (name == "rootViewController") {
      window.rootViewController = NACRE_OBJECT_OR_NIL(value, UIViewController, name);
    } else if (name == "windowScene") {
      window.windowScene = NACRE_OBJECT_OR_NIL(value, UIWindowScene, name);
    }
  }
}

void ReadSceneObjectArray(id object, const std::string& name,
                          std::vector<nacre::NativeObjectRef>& refs) {
  if ([object isKindOfClass:UINavigationItem.class]) {
    UINavigationItem* item = (UINavigationItem*)object;
    NSArray<UIBarButtonItem*>* list = nil;
    if (name == "leftBarButtonItems") list = item.leftBarButtonItems;
    else if (name == "rightBarButtonItems") list = item.rightBarButtonItems;
    for (UIBarButtonItem* b in list) {
      refs.push_back({NacreKeep(b), "UIBarButtonItem"});
    }
  }
  if ([object isKindOfClass:UINavigationController.class] &&
      name == "viewControllers") {
    for (UIViewController* vc in ((UINavigationController*)object).viewControllers) {
      refs.push_back({NacreKeep(vc), "UIViewController"});
    }
  }
  if ([object isKindOfClass:UITabBarController.class] && name == "viewControllers") {
    for (UIViewController* vc in ((UITabBarController*)object).viewControllers) {
      refs.push_back({NacreKeep(vc), ControllerClassName(vc)});
    }
  }
  if ([object isKindOfClass:UIViewController.class] && name == "childViewControllers") {
    for (UIViewController* vc in ((UIViewController*)object).childViewControllers) {
      refs.push_back({NacreKeep(vc), ControllerClassName(vc)});
    }
  }
}

// Writable object-array properties, only the navigation stack for now. A wrong type is rejected
// outright rather than swallowed as nil, so "wrong argument type but a handle is present ->
// silently ignored" does not happen here.
BOOL WriteSceneObjectArray(id object, const std::string& name,
                           const std::vector<void*>& values, std::string* error) {
  if ([object isKindOfClass:UINavigationItem.class] &&
      (name == "leftBarButtonItems" || name == "rightBarButtonItems")) {
    NSMutableArray<UIBarButtonItem*>* items = [NSMutableArray array];
    for (void* ptr : values) {
      id b = (__bridge id)ptr;
      if (![b isKindOfClass:UIBarButtonItem.class]) {
        *error = "bar button items only accept UIBarButtonItem";
        return YES;
      }
      [items addObject:b];
    }
    UINavigationItem* item = (UINavigationItem*)object;
    if (name == "leftBarButtonItems") item.leftBarButtonItems = items;
    else item.rightBarButtonItems = items;
    return YES;
  }
  if ([object isKindOfClass:UITabBarController.class] && name == "viewControllers") {
    NSMutableArray<UIViewController*>* list = [NSMutableArray array];
    for (void* ptr : values) {
      id vc = (__bridge id)ptr;
      if (![vc isKindOfClass:UIViewController.class]) {
        *error = "viewControllers only accepts UIViewController";
        return YES;
      }
      [list addObject:vc];
    }
    ((UITabBarController*)object).viewControllers = list;
    return YES;
  }
  if ([object isKindOfClass:UINavigationController.class] &&
      name == "viewControllers") {
    NSMutableArray<UIViewController*>* list = [NSMutableArray array];
    for (void* ptr : values) {
      id vc = (__bridge id)ptr;
      if (![vc isKindOfClass:UIViewController.class]) {
        *error = "viewControllers only accepts UIViewController";
        return YES;
      }
      [list addObject:vc];
    }
    ((UINavigationController*)object).viewControllers = list;
    return YES;
  }
  return NO;
}

}  // namespace nacre_bridge
