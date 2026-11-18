// Scrolling and stacking. UIScrollView and UIStackView.
//
// Property dispatch is split by capability domain; this file holds only this domain. The calling
// order is in NacreProperties.mm.

#import "NacreBridge.h"

namespace nacre_bridge {

// Defined in NacreEnumsScroll.mm. The other scroll enums are declared in the internal header; this
// one was moved over from the text view domain at a time when the internal header could not be
// changed, so it is declared in the file that uses it.
// A signature mismatch fails at link time
NACRE_ENUM_DECL(KeyboardDismissMode, UIScrollViewKeyboardDismissMode)

id ReadScrollProperty(id object, NSString* key) {
  id value = nil;
  if (value == nil && [object isKindOfClass:UIScrollView.class]) {
    UIScrollView* sv = (UIScrollView*)object;
    if ([key isEqualToString:@"contentOffset"]) {
      value = PointToJSON(sv.contentOffset);
    } else if ([key isEqualToString:@"contentSize"]) {
      value = SizeToJSON(sv.contentSize);
    } else if ([key isEqualToString:@"contentInset"]) {
      value = InsetsToJSON(sv.contentInset);
    } else if ([key isEqualToString:@"adjustedContentInset"]) {
      value = InsetsToJSON(sv.adjustedContentInset);
    } else if ([key isEqualToString:@"contentInsetAdjustmentBehavior"]) {
      value = NameForContentInsetAdjustmentBehavior(sv.contentInsetAdjustmentBehavior);
    } else if ([key isEqualToString:@"automaticallyAdjustsScrollIndicatorInsets"]) {
      value = @(sv.automaticallyAdjustsScrollIndicatorInsets);
    } else if ([key isEqualToString:@"isScrollEnabled"]) {
      value = @(sv.isScrollEnabled);
    } else if ([key isEqualToString:@"isDirectionalLockEnabled"]) {
      value = @(sv.isDirectionalLockEnabled);
    } else if ([key isEqualToString:@"bounces"]) {
      value = @(sv.bounces);
    } else if ([key isEqualToString:@"alwaysBounceVertical"]) {
      value = @(sv.alwaysBounceVertical);
    } else if ([key isEqualToString:@"alwaysBounceHorizontal"]) {
      value = @(sv.alwaysBounceHorizontal);
    } else if ([key isEqualToString:@"isPagingEnabled"]) {
      value = @(sv.isPagingEnabled);
    } else if ([key isEqualToString:@"scrollsToTop"]) {
      value = @(sv.scrollsToTop);
    } else if ([key isEqualToString:@"showsVerticalScrollIndicator"]) {
      value = @(sv.showsVerticalScrollIndicator);
    } else if ([key isEqualToString:@"showsHorizontalScrollIndicator"]) {
      value = @(sv.showsHorizontalScrollIndicator);
    } else if ([key isEqualToString:@"indicatorStyle"]) {
      value = NameForIndicatorStyle(sv.indicatorStyle);
    } else if ([key isEqualToString:@"verticalScrollIndicatorInsets"]) {
      value = InsetsToJSON(sv.verticalScrollIndicatorInsets);
    } else if ([key isEqualToString:@"horizontalScrollIndicatorInsets"]) {
      value = InsetsToJSON(sv.horizontalScrollIndicatorInsets);
    } else if ([key isEqualToString:@"decelerationRate"]) {
      value = ValueForDecelerationRate(sv.decelerationRate);
    } else if ([key isEqualToString:@"keyboardDismissMode"]) {
      value = NameForKeyboardDismissMode(sv.keyboardDismissMode);
    } else if ([key isEqualToString:@"delaysContentTouches"]) {
      value = @(sv.delaysContentTouches);
    } else if ([key isEqualToString:@"canCancelContentTouches"]) {
      value = @(sv.canCancelContentTouches);
    } else if ([key isEqualToString:@"isTracking"]) {
      value = @(sv.isTracking);
    } else if ([key isEqualToString:@"isDragging"]) {
      value = @(sv.isDragging);
    } else if ([key isEqualToString:@"isDecelerating"]) {
      value = @(sv.isDecelerating);
    } else if ([key isEqualToString:@"isScrollAnimating"]) {
      value = @(sv.isScrollAnimating);
    }
  }

  if (value == nil && [object isKindOfClass:UIStackView.class]) {
    UIStackView* stack = (UIStackView*)object;
    if ([key isEqualToString:@"axis"]) {
      value = NameForLayoutConstraintAxis(stack.axis);
    } else if ([key isEqualToString:@"distribution"]) {
      value = NameForStackDistribution(stack.distribution);
    } else if ([key isEqualToString:@"alignment"]) {
      // Aliases converge here: leading and top are the same value, and reads always give leading
      value = NameForStackAlignment(stack.alignment);
    } else if ([key isEqualToString:@"spacing"]) {
      value = ValueForStackSpacing(stack.spacing);
    } else if ([key isEqualToString:@"isBaselineRelativeArrangement"]) {
      value = @(stack.isBaselineRelativeArrangement);
    } else if ([key isEqualToString:@"isLayoutMarginsRelativeArrangement"]) {
      value = @(stack.isLayoutMarginsRelativeArrangement);
    }
  }
  return value;
}

BOOL WriteScrollProperty(id object, NSString* key, id value,
                      std::string* error) {
  if ([object isKindOfClass:UIScrollView.class]) {
    UIScrollView* sv = (UIScrollView*)object;
    if ([key isEqualToString:@"contentOffset"]) {
      sv.contentOffset = JSONToPoint(value);
      return YES;
    }
    if ([key isEqualToString:@"contentSize"]) {
      sv.contentSize = JSONToSize(value);
      return YES;
    }
    if ([key isEqualToString:@"contentInset"]) {
      sv.contentInset = JSONToInsets(value);
      return YES;
    }
    if ([key isEqualToString:@"contentInsetAdjustmentBehavior"]) {
      UIScrollViewContentInsetAdjustmentBehavior b;
      if (!ContentInsetAdjustmentBehaviorFromName(value, &b)) {
        *error = EnumError(@"contentInsetAdjustmentBehavior", value,
                           NamesForContentInsetAdjustmentBehavior());
        return YES;
      }
      sv.contentInsetAdjustmentBehavior = b;
      return YES;
    }
    if ([key isEqualToString:@"automaticallyAdjustsScrollIndicatorInsets"]) {
      sv.automaticallyAdjustsScrollIndicatorInsets = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"isScrollEnabled"]) {
      sv.scrollEnabled = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"isDirectionalLockEnabled"]) {
      sv.directionalLockEnabled = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"bounces"]) { sv.bounces = NACRE_BOOL(value, key); return YES; }
    if ([key isEqualToString:@"alwaysBounceVertical"]) {
      sv.alwaysBounceVertical = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"alwaysBounceHorizontal"]) {
      sv.alwaysBounceHorizontal = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"isPagingEnabled"]) {
      sv.pagingEnabled = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"scrollsToTop"]) {
      sv.scrollsToTop = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"showsVerticalScrollIndicator"]) {
      sv.showsVerticalScrollIndicator = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"showsHorizontalScrollIndicator"]) {
      sv.showsHorizontalScrollIndicator = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"indicatorStyle"]) {
      UIScrollViewIndicatorStyle style;
      if (!IndicatorStyleFromName(value, &style)) {
        *error = EnumError(@"indicatorStyle", value, NamesForIndicatorStyle());
        return YES;
      }
      sv.indicatorStyle = style;
      return YES;
    }
    if ([key isEqualToString:@"verticalScrollIndicatorInsets"]) {
      sv.verticalScrollIndicatorInsets = JSONToInsets(value);
      return YES;
    }
    if ([key isEqualToString:@"horizontalScrollIndicatorInsets"]) {
      sv.horizontalScrollIndicatorInsets = JSONToInsets(value);
      return YES;
    }
    if ([key isEqualToString:@"decelerationRate"]) {
      CGFloat rate;
      if (!DecelerationRateFromValue(value, &rate)) {
        *error = EnumError(@"decelerationRate", value, NamesForDecelerationRate());
        return YES;
      }
      sv.decelerationRate = rate;
      return YES;
    }
    if ([key isEqualToString:@"keyboardDismissMode"]) {
      UIScrollViewKeyboardDismissMode mode;
      if (!KeyboardDismissModeFromName(value, &mode)) {
        *error = EnumError(@"keyboardDismissMode", value, NamesForKeyboardDismissMode());
        return YES;
      }
      sv.keyboardDismissMode = mode;
      return YES;
    }
    if ([key isEqualToString:@"delaysContentTouches"]) {
      sv.delaysContentTouches = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"canCancelContentTouches"]) {
      sv.canCancelContentTouches = NACRE_BOOL(value, key);
      return YES;
    }
  }

  if ([object isKindOfClass:UIStackView.class]) {
    UIStackView* stack = (UIStackView*)object;
    if ([key isEqualToString:@"axis"]) {
      UILayoutConstraintAxis axis;
      if (!LayoutConstraintAxisFromName(value, &axis)) {
        *error = EnumError(@"axis", value, NamesForLayoutConstraintAxis());
        return YES;
      }
      stack.axis = axis;
      return YES;
    }
    if ([key isEqualToString:@"distribution"]) {
      UIStackViewDistribution d;
      if (!StackDistributionFromName(value, &d)) {
        *error = EnumError(@"distribution", value, NamesForStackDistribution());
        return YES;
      }
      stack.distribution = d;
      return YES;
    }
    if ([key isEqualToString:@"alignment"]) {
      UIStackViewAlignment a;
      if (!StackAlignmentFromName(value, &a)) {
        *error = EnumError(@"alignment", value, NamesForStackAlignment());
        return YES;
      }
      stack.alignment = a;
      return YES;
    }
    if ([key isEqualToString:@"spacing"]) {
      CGFloat spacing;
      if (!StackSpacingFromValue(value, &spacing, NO)) {
        *error = EnumError(@"spacing", value, NamesForStackSpacing(NO));
        return YES;
      }
      stack.spacing = spacing;
      return YES;
    }
    if ([key isEqualToString:@"isBaselineRelativeArrangement"]) {
      stack.baselineRelativeArrangement = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"isLayoutMarginsRelativeArrangement"]) {
      stack.layoutMarginsRelativeArrangement = NACRE_BOOL(value, key);
      return YES;
    }
  }
  return NO;
}

nacre::NativeObjectRef ReadScrollObjectProperty(id object,
                                            const std::string& name) {
  // The two layout guides: the standard scroll-view-containing-a-stack-view setup relies entirely
  // on them.
  // contentLayoutGuide sets how big the content is, frameLayoutGuide sets the visible area
  if ([object isKindOfClass:UIScrollView.class]) {
    UIScrollView* sv = (UIScrollView*)object;
    if (name == "contentLayoutGuide") {
      return {NacreKeep(sv.contentLayoutGuide), "UILayoutGuide"};
    }
    if (name == "frameLayoutGuide") {
      return {NacreKeep(sv.frameLayoutGuide), "UILayoutGuide"};
    }
  }
  return {};
}

void ReadScrollObjectArray(id object, const std::string& name,
                        std::vector<nacre::NativeObjectRef>& refs) {
  // arrangedSubviews is a subset of subviews, but its order is decided by the stack's arrangement,
  // not the subviews' z-order, so both must be readable
  if ([object isKindOfClass:UIStackView.class] && name == "arrangedSubviews") {
    for (UIView* child in ((UIStackView*)object).arrangedSubviews) {
      refs.push_back({NacreKeep(child), "UIView"});
    }
  }
}

}  // namespace nacre_bridge
