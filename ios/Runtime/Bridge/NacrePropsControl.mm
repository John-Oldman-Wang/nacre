// Controls. UIControl and UIButton; UIButton's branch must come before UIControl's, since it is a
// subclass.
//
// Property dispatch is split by capability domain; this file holds only this domain. The calling
// order is in NacreProperties.mm.

#import "NacreBridge.h"

namespace nacre_bridge {

id ReadControlProperty(id object, NSString* key) {
  id value = nil;
  if ([object isKindOfClass:UITextField.class]) {
    UITextField* field = (UITextField*)object;
    if ([key isEqualToString:@"text"]) return field.text ?: @"";
    if ([key isEqualToString:@"placeholder"]) return field.placeholder;
    if ([key isEqualToString:@"isEditing"]) return @(field.isEditing);
    if ([key isEqualToString:@"isSecureTextEntry"]) return @(field.isSecureTextEntry);
    if ([key isEqualToString:@"clearsOnBeginEditing"]) return @(field.clearsOnBeginEditing);
    if ([key isEqualToString:@"adjustsFontSizeToFitWidth"]) {
      return @(field.adjustsFontSizeToFitWidth);
    }
    if ([key isEqualToString:@"minimumFontSize"]) return @(field.minimumFontSize);
    if ([key isEqualToString:@"textAlignment"]) {
      return NameForTextAlignment(field.textAlignment);
    }
    if ([key isEqualToString:@"enablesReturnKeyAutomatically"]) {
      return @(field.enablesReturnKeyAutomatically);
    }
    if ([key isEqualToString:@"keyboardType"]) return NameForKeyboardType(field.keyboardType);
    if ([key isEqualToString:@"returnKeyType"]) return NameForReturnKeyType(field.returnKeyType);
    if ([key isEqualToString:@"autocapitalizationType"]) {
      return NameForTextAutocapitalizationType(field.autocapitalizationType);
    }
    if ([key isEqualToString:@"autocorrectionType"]) {
      return NameForTextAutocorrectionType(field.autocorrectionType);
    }
    if ([key isEqualToString:@"spellCheckingType"]) {
      return NameForTextSpellCheckingType(field.spellCheckingType);
    }
    if ([key isEqualToString:@"keyboardAppearance"]) {
      return NameForKeyboardAppearance(field.keyboardAppearance);
    }
    if ([key isEqualToString:@"borderStyle"]) return NameForTextBorderStyle(field.borderStyle);
    if ([key isEqualToString:@"clearButtonMode"]) {
      return NameForTextFieldViewMode(field.clearButtonMode);
    }
    // nil when never configured; JS reads null
    if ([key isEqualToString:@"textContentType"]) {
      return NameForTextContentType(field.textContentType);
    }
  }
  if ([object isKindOfClass:UITabBarItem.class]) {
    UITabBarItem* item = (UITabBarItem*)object;
    if ([key isEqualToString:@"title"]) {
      value = item.title;
    } else if ([key isEqualToString:@"isEnabled"]) {
      value = @(item.isEnabled);
    } else if ([key isEqualToString:@"tag"]) {
      value = @(item.tag);
    } else if ([key isEqualToString:@"badgeValue"]) {
      value = item.badgeValue;
    }
  }
  if ([object isKindOfClass:UIBarButtonItem.class]) {
    UIBarButtonItem* item = (UIBarButtonItem*)object;
    if ([key isEqualToString:@"style"]) {
      value = NameForBarButtonItemStyle(item.style);
    } else if ([key isEqualToString:@"width"]) {
      value = @(item.width);
    } else if ([key isEqualToString:@"isHidden"]) {
      value = @(item.isHidden);
    } else if ([key isEqualToString:@"title"]) {
      value = item.title;
    } else if ([key isEqualToString:@"isEnabled"]) {
      value = @(item.isEnabled);
    } else if ([key isEqualToString:@"tag"]) {
      value = @(item.tag);
    }
  }
  // UIButton comes before UIControl: it is a subclass of UIControl
  if (value == nil && [object isKindOfClass:UIButton.class]) {
    UIButton* button = (UIButton*)object;
    if ([key isEqualToString:@"buttonType"]) {
      value = NameForButtonType(button.buttonType);
    } else if ([key isEqualToString:@"role"]) {
      value = NameForButtonRole(button.role);
    } else if ([key isEqualToString:@"currentTitle"]) {
      value = button.currentTitle;
    }
  }

  // UIControl comes after UIView: it is a subclass of UIView, and the names do not overlap
  if (value == nil && [object isKindOfClass:UIControl.class]) {
    UIControl* control = (UIControl*)object;
    if ([key isEqualToString:@"isEnabled"]) {
      value = @(control.isEnabled);
    } else if ([key isEqualToString:@"isSelected"]) {
      value = @(control.isSelected);
    } else if ([key isEqualToString:@"isHighlighted"]) {
      value = @(control.isHighlighted);
    } else if ([key isEqualToString:@"isTracking"]) {
      value = @(control.isTracking);
    } else if ([key isEqualToString:@"isTouchInside"]) {
      value = @(control.isTouchInside);
    } else if ([key isEqualToString:@"state"]) {
      // normal is 0 and cannot be split out of a mask, so it is given separately
      NSArray<NSString*>* names = NamesInControlState(control.state);
      value = names.count > 0 ? names : @[ @"normal" ];
    } else if ([key isEqualToString:@"contentHorizontalAlignment"]) {
      value = NameForControlHorizontalAlignment(control.contentHorizontalAlignment);
    } else if ([key isEqualToString:@"contentVerticalAlignment"]) {
      value = NameForControlVerticalAlignment(control.contentVerticalAlignment);
    }
  }
  return value;
}

BOOL WriteControlProperty(id object, NSString* key, id value,
                      std::string* error) {
  if ([object isKindOfClass:UITextField.class]) {
    UITextField* field = (UITextField*)object;
    if ([key isEqualToString:@"text"]) {
      field.text = [value isKindOfClass:NSString.class] ? value : @"";
      return YES;
    }
    if ([key isEqualToString:@"placeholder"]) {
      field.placeholder = [value isKindOfClass:NSString.class] ? value : nil;
      return YES;
    }
    if ([key isEqualToString:@"isSecureTextEntry"]) {
      field.secureTextEntry = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"clearsOnBeginEditing"]) {
      field.clearsOnBeginEditing = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"adjustsFontSizeToFitWidth"]) {
      field.adjustsFontSizeToFitWidth = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"minimumFontSize"]) {
      field.minimumFontSize = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"textAlignment"]) {
      NSTextAlignment out;
      if (!TextAlignmentFromName(value, &out)) {
        *error = EnumError(@"textAlignment", value, NamesForTextAlignment());
        return YES;
      }
      field.textAlignment = out;
      return YES;
    }
    if ([key isEqualToString:@"enablesReturnKeyAutomatically"]) {
      field.enablesReturnKeyAutomatically = NACRE_BOOL(value, key);
      return YES;
    }
    // These eight have the same shape but are **not expanded with a macro**: check-api.sh extracts
    // property names from the string literal after isEqualToString, and a macro would hide it as
    // @KEY, making these eight properties vanish from the three-way check. Being visible to the
    // check matters more than saving a few lines.
    if ([key isEqualToString:@"keyboardType"]) {
      UIKeyboardType out;
      if (!KeyboardTypeFromName(value, &out)) {
        *error = EnumError(@"keyboardType", value, NamesForKeyboardType());
        return YES;
      }
      field.keyboardType = out;
      return YES;
    }
    if ([key isEqualToString:@"returnKeyType"]) {
      UIReturnKeyType out;
      if (!ReturnKeyTypeFromName(value, &out)) {
        *error = EnumError(@"returnKeyType", value, NamesForReturnKeyType());
        return YES;
      }
      field.returnKeyType = out;
      return YES;
    }
    if ([key isEqualToString:@"autocapitalizationType"]) {
      UITextAutocapitalizationType out;
      if (!TextAutocapitalizationTypeFromName(value, &out)) {
        *error = EnumError(@"autocapitalizationType", value, NamesForTextAutocapitalizationType());
        return YES;
      }
      field.autocapitalizationType = out;
      return YES;
    }
    if ([key isEqualToString:@"autocorrectionType"]) {
      UITextAutocorrectionType out;
      if (!TextAutocorrectionTypeFromName(value, &out)) {
        *error = EnumError(@"autocorrectionType", value, NamesForTextAutocorrectionType());
        return YES;
      }
      field.autocorrectionType = out;
      return YES;
    }
    if ([key isEqualToString:@"spellCheckingType"]) {
      UITextSpellCheckingType out;
      if (!TextSpellCheckingTypeFromName(value, &out)) {
        *error = EnumError(@"spellCheckingType", value, NamesForTextSpellCheckingType());
        return YES;
      }
      field.spellCheckingType = out;
      return YES;
    }
    if ([key isEqualToString:@"keyboardAppearance"]) {
      UIKeyboardAppearance out;
      if (!KeyboardAppearanceFromName(value, &out)) {
        *error = EnumError(@"keyboardAppearance", value, NamesForKeyboardAppearance());
        return YES;
      }
      field.keyboardAppearance = out;
      return YES;
    }
    if ([key isEqualToString:@"borderStyle"]) {
      UITextBorderStyle out;
      if (!TextBorderStyleFromName(value, &out)) {
        *error = EnumError(@"borderStyle", value, NamesForTextBorderStyle());
        return YES;
      }
      field.borderStyle = out;
      return YES;
    }
    if ([key isEqualToString:@"clearButtonMode"]) {
      UITextFieldViewMode out;
      if (!TextFieldViewModeFromName(value, &out)) {
        *error = EnumError(@"clearButtonMode", value, NamesForTextFieldViewMode());
        return YES;
      }
      field.clearButtonMode = out;
      return YES;
    }
    if ([key isEqualToString:@"textContentType"]) {
      if (value == nil || value == NSNull.null) {
        field.textContentType = nil;
        return YES;
      }
      UITextContentType out = nil;
      if (!TextContentTypeFromName(value, &out)) {
        *error = EnumError(@"textContentType", value, NamesForTextContentType());
        return YES;
      }
      field.textContentType = out;
      return YES;
    }
  }
  if ([object isKindOfClass:UITabBarItem.class]) {
    UITabBarItem* item = (UITabBarItem*)object;
    auto str = [&](id v) -> NSString* {
      return [v isKindOfClass:NSString.class] ? (NSString*)v : nil;
    };
    if ([key isEqualToString:@"title"]) { item.title = str(value); return YES; }
    if ([key isEqualToString:@"isEnabled"]) { item.enabled = NACRE_BOOL(value, key); return YES; }
    if ([key isEqualToString:@"tag"]) { item.tag = NACRE_INT(value, key); return YES; }
    if ([key isEqualToString:@"badgeValue"]) { item.badgeValue = str(value); return YES; }
  }
  if ([object isKindOfClass:UIBarButtonItem.class]) {
    UIBarButtonItem* item = (UIBarButtonItem*)object;
    if ([key isEqualToString:@"style"]) {
      UIBarButtonItemStyle style;
      if (!BarButtonItemStyleFromName(value, &style)) {
        *error = EnumError(@"style", value, NamesForBarButtonItemStyle());
        return YES;
      }
      item.style = style;
      return YES;
    }
    if ([key isEqualToString:@"width"]) { item.width = NACRE_NUM(value, key); return YES; }
    if ([key isEqualToString:@"isHidden"]) { item.hidden = NACRE_BOOL(value, key); return YES; }
    if ([key isEqualToString:@"title"]) {
      item.title = [value isKindOfClass:NSString.class] ? value : nil;
      return YES;
    }
    if ([key isEqualToString:@"isEnabled"]) {
      item.enabled = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"tag"]) { item.tag = NACRE_INT(value, key); return YES; }
  }
  if ([object isKindOfClass:UIButton.class]) {
    if ([key isEqualToString:@"role"]) {
      UIButtonRole role;
      if (!ButtonRoleFromName(value, &role)) {
        *error = EnumError(@"role", value, NamesForButtonRole());
        return YES;
      }
      ((UIButton*)object).role = role;
      return YES;
    }
  }

  if ([object isKindOfClass:UIControl.class]) {
    UIControl* control = (UIControl*)object;
    if ([key isEqualToString:@"isEnabled"]) { control.enabled = NACRE_BOOL(value, key); return YES; }
    if ([key isEqualToString:@"isSelected"]) { control.selected = NACRE_BOOL(value, key); return YES; }
    if ([key isEqualToString:@"isHighlighted"]) {
      control.highlighted = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"contentHorizontalAlignment"]) {
      UIControlContentHorizontalAlignment a;
      if (!ControlHorizontalAlignmentFromName(value, &a)) {
        *error = EnumError(@"contentHorizontalAlignment", value,
                           NamesForControlHorizontalAlignment());
        return YES;
      }
      control.contentHorizontalAlignment = a;
      return YES;
    }
    if ([key isEqualToString:@"contentVerticalAlignment"]) {
      UIControlContentVerticalAlignment a;
      if (!ControlVerticalAlignmentFromName(value, &a)) {
        *error = EnumError(@"contentVerticalAlignment", value,
                           NamesForControlVerticalAlignment());
        return YES;
      }
      control.contentVerticalAlignment = a;
      return YES;
    }
  }
  return NO;
}

nacre::NativeObjectRef ReadControlObjectProperty(id object,
                                            const std::string& name) {
  if ([object isKindOfClass:UITabBarItem.class]) {
    UITabBarItem* item = (UITabBarItem*)object;
    if (name == "image") return {NacreKeep(item.image), "UIImage"};
    if (name == "selectedImage") return {NacreKeep(item.selectedImage), "UIImage"};
    if (name == "badgeColor") return {NacreKeep(item.badgeColor), "UIColor"};
  }
  if ([object isKindOfClass:UIBarButtonItem.class]) {
    UIBarButtonItem* item = (UIBarButtonItem*)object;
    if (name == "customView") {
      return {NacreKeep(item.customView), "UIView"};
    }
    if (name == "image") {
      return {NacreKeep(item.image), "UIImage"};
    }
  }
  if ([object isKindOfClass:UIButton.class]) {
    UIButton* button = (UIButton*)object;
    if (name == "titleLabel") return {NacreKeep(button.titleLabel), "UILabel"};
    if (name == "imageView") return {NacreKeep(button.imageView), "UIImageView"};
    if (name == "currentTitleColor") {
      return {NacreKeep(button.currentTitleColor), "UIColor"};
    }
    if (name == "currentImage") return {NacreKeep(button.currentImage), "UIImage"};
    if (name == "currentBackgroundImage") {
      return {NacreKeep(button.currentBackgroundImage), "UIImage"};
    }
  }
  return {};
}

void WriteControlObjectProperty(id object, const std::string& name, id value,
                                std::string* error) {
  if ([object isKindOfClass:UITabBarItem.class]) {
    UITabBarItem* item = (UITabBarItem*)object;
    if (name == "image") {
      item.image = NACRE_OBJECT_OR_NIL(value, UIImage, name);
    } else if (name == "selectedImage") {
      item.selectedImage = NACRE_OBJECT_OR_NIL(value, UIImage, name);
    } else if (name == "badgeColor") {
      item.badgeColor = NACRE_OBJECT_OR_NIL(value, UIColor, name);
    }
    return;
  }
  if ([object isKindOfClass:UIBarButtonItem.class]) {
    UIBarButtonItem* item = (UIBarButtonItem*)object;
    if (name == "customView") {
      item.customView = NACRE_OBJECT_OR_NIL(value, UIView, name);
    } else if (name == "image") {
      item.image = NACRE_OBJECT_OR_NIL(value, UIImage, name);
    }
  }
}

}  // namespace nacre_bridge
