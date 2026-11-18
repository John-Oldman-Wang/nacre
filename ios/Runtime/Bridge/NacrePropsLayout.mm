// Auto Layout. NSLayoutConstraint and UILayoutGuide.
//
// Property dispatch is split by capability domain; this file holds only this domain. The calling
// order is in NacreProperties.mm.

#import "NacreBridge.h"

namespace nacre_bridge {

id ReadLayoutProperty(id object, NSString* key) {
  id value = nil;
  // The keyboard layout guide's own three switches
  if ([object isKindOfClass:UIKeyboardLayoutGuide.class]) {
    UIKeyboardLayoutGuide* guide = (UIKeyboardLayoutGuide*)object;
    if ([key isEqualToString:@"followsUndockedKeyboard"]) {
      return @(guide.followsUndockedKeyboard);
    }
    if ([key isEqualToString:@"keyboardDismissPadding"]) {
      return @(guide.keyboardDismissPadding);
    }
  }
  if (value == nil && [object isKindOfClass:NSLayoutConstraint.class]) {
    NSLayoutConstraint* c = (NSLayoutConstraint*)object;
    if ([key isEqualToString:@"isActive"]) {
      value = @(c.isActive);
    } else if ([key isEqualToString:@"constant"]) {
      value = @(c.constant);
    } else if ([key isEqualToString:@"multiplier"]) {
      value = @(c.multiplier);
    } else if ([key isEqualToString:@"priority"]) {
      // Reads are always numbers: values like 749 have no name
      value = @(c.priority);
    } else if ([key isEqualToString:@"relation"]) {
      value = NameForLayoutRelation(c.relation);
    } else if ([key isEqualToString:@"firstAttribute"]) {
      value = NameForLayoutAttribute(c.firstAttribute);
    } else if ([key isEqualToString:@"secondAttribute"]) {
      value = NameForLayoutAttribute(c.secondAttribute);
    } else if ([key isEqualToString:@"identifier"]) {
      value = c.identifier;
    }
  }

  if (value == nil && [object isKindOfClass:UILayoutGuide.class]) {
    UILayoutGuide* guide = (UILayoutGuide*)object;
    if ([key isEqualToString:@"layoutFrame"]) {
      value = RectToJSON(guide.layoutFrame);
    } else if ([key isEqualToString:@"identifier"]) {
      value = guide.identifier;
    }
  }
  return value;
}

BOOL WriteLayoutProperty(id object, NSString* key, id value,
                      std::string* error) {
  if ([object isKindOfClass:UIKeyboardLayoutGuide.class]) {
    UIKeyboardLayoutGuide* guide = (UIKeyboardLayoutGuide*)object;
    if ([key isEqualToString:@"followsUndockedKeyboard"]) {
      guide.followsUndockedKeyboard = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"keyboardDismissPadding"]) {
      guide.keyboardDismissPadding = NACRE_NUM(value, key);
      return YES;
    }
  }
  if ([object isKindOfClass:NSLayoutConstraint.class]) {
    NSLayoutConstraint* c = (NSLayoutConstraint*)object;
    if ([key isEqualToString:@"constant"]) { c.constant = NACRE_NUM(value, key); return YES; }
    if ([key isEqualToString:@"identifier"]) {
      c.identifier = [value isKindOfClass:NSString.class] ? value : nil;
      return YES;
    }
    if ([key isEqualToString:@"priority"]) {
      UILayoutPriority priority;
      if (!LayoutPriorityFromValue(value, &priority)) {
        *error = EnumError(@"priority", value, NamesForLayoutPriority());
        return YES;
      }
      c.priority = priority;
      return YES;
    }
    if ([key isEqualToString:@"isActive"]) {
      // When the two ends have no common ancestor, UIKit throws NSGenericException. Uncaught, the
      // whole app goes down, and this is a mistake in JS, so it must become a JS exception. This is
      // one of the few places that catch NSException; the criterion is "not catching costs a crash,
      // and the mistake is the caller's".
      @try {
        c.active = NACRE_BOOL(value, key);
      } @catch (NSException* e) {
        *error = [NSString stringWithFormat:@"failed to activate constraint: %@", e.reason].UTF8String;
      }
      return YES;
    }
  }

  if ([object isKindOfClass:UILayoutGuide.class]) {
    if ([key isEqualToString:@"identifier"]) {
      ((UILayoutGuide*)object).identifier =
          [value isKindOfClass:NSString.class] ? value : @"";
      return YES;
    }
  }
  return NO;
}

nacre::NativeObjectRef ReadLayoutObjectProperty(id object,
                                            const std::string& name) {
  // UIWindow is also a UIView, so this comes after UIWindow's branch; the names do not overlap.
  if ([object isKindOfClass:UILayoutGuide.class]) {
    UILayoutGuide* guide = (UILayoutGuide*)object;
    if (name == "owningView") return {NacreKeep(guide.owningView), "UIView"};
    nacre::NativeObjectRef anchor = AnchorNamed(guide, name);
    if (anchor.ptr != nullptr) return anchor;
  }

  if ([object isKindOfClass:NSLayoutConstraint.class]) {
    NSLayoutConstraint* c = (NSLayoutConstraint*)object;
    // firstItem / secondItem are deliberately not exposed: they are assign, so once the view dies
    // they are dangling pointers, and the header itself says "Access to these properties is not
    // recommended".
    if (name == "firstAnchor") {
      return {NacreKeep(c.firstAnchor), AnchorClassName(c.firstAnchor)};
    }
    if (name == "secondAnchor") {
      return {NacreKeep(c.secondAnchor), AnchorClassName(c.secondAnchor)};
    }
  }
  return {};
}

}  // namespace nacre_bridge
