// Local storage: NSUserDefaults.
//
// A file of its own rather than part of NacreMethods.mm, for two reasons that both hold: that file
// was already 817 lines, past the agreed 800-line limit; and "local storage" has nothing to do with
// view methods.
//
// This dispatch chain is newly written, so per the established rule it **returns whether it claims
// the call** rather than "falling through within one function"; that way splitting files later is a
// pure move, with no new return convention.
#import "NacreBridge.h"

#import <Foundation/Foundation.h>

namespace nacre_bridge {

// Reading the class-level property: NSUserDefaults.standardUserDefaults
nacre::NativeObjectRef StorageClassObject(const std::string& className,
                                          const std::string& name) {
  if (className == "NSUserDefaults" && name == "standardUserDefaults") {
    return {NacreKeep(NSUserDefaults.standardUserDefaults), "NSUserDefaults"};
  }
  return {};
}

bool StorageCallMethod(id object, const std::string& name, const std::string& argsJSON,
                       std::string* out, std::string* error) {
  if (![object isKindOfClass:NSUserDefaults.class]) return false;
  NSUserDefaults* defaults = (NSUserDefaults*)object;
  NSString* sel = @(name.c_str());
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];

  auto keyArg = [&](NSUInteger i) -> NSString* {
    id v = i < args.count ? args[i] : nil;
    return [v isKindOfClass:NSString.class] ? (NSString*)v : nil;
  };

  // The key must be a string. The JS side already checks once; this is the second check. A write
  // that fails without an error is the kind of bug this project keeps refusing
  NSString* key = keyArg(0);
  if ([sel isEqualToString:@"objectForKey:"] ||
      [sel isEqualToString:@"removeObjectForKey:"] ||
      [sel isEqualToString:@"stringForKey:"] ||
      [sel isEqualToString:@"integerForKey:"] ||
      [sel isEqualToString:@"doubleForKey:"] ||
      [sel isEqualToString:@"boolForKey:"] ||
      [sel isEqualToString:@"arrayForKey:"] ||
      [sel isEqualToString:@"dictionaryForKey:"] ||
      [sel isEqualToString:@"stringArrayForKey:"] ||
      [sel isEqualToString:@"setObject:forKey:"]) {
    NSUInteger keyIndex = [sel isEqualToString:@"setObject:forKey:"] ? 1 : 0;
    key = keyArg(keyIndex);
    if (key == nil) {
      *error = [NSString stringWithFormat:@"%@: key must be a string", sel].UTF8String;
      return true;
    }
  }

  if ([sel isEqualToString:@"objectForKey:"]) {
    *out = EncodeJSON([defaults objectForKey:key]);
  } else if ([sel isEqualToString:@"setObject:forKey:"]) {
    id value = args.count > 0 ? args[0] : nil;
    if (value == nil || value == NSNull.null) {
      // Consistent with ObjC's setObject:nil: writing null means deleting
      [defaults removeObjectForKey:key];
      *out = "null";
      return true;
    }
    // Storing a non-plist object makes ObjC throw NSException, which for us means a crash. The JS
    // side has already validated every level; this is a fallback
    if (![NSPropertyListSerialization propertyList:value
                                  isValidForFormat:NSPropertyListBinaryFormat_v1_0]) {
      *error = [NSString stringWithFormat:
                    @"set: value for '%@' is not storable; only strings, finite numbers, "
                     "booleans, arrays and plain objects of those", key].UTF8String;
      return true;
    }
    [defaults setObject:value forKey:key];
    *out = "null";
  } else if ([sel isEqualToString:@"removeObjectForKey:"]) {
    [defaults removeObjectForKey:key];
    *out = "null";
  } else if ([sel isEqualToString:@"registerDefaults:"]) {
    id table = args.count > 0 ? args[0] : nil;
    if (![table isKindOfClass:NSDictionary.class]) {
      *error = "registerDefaults: needs an object";
      return true;
    }
    for (id k in (NSDictionary*)table) {
      if (![k isKindOfClass:NSString.class]) {
        *error = "registerDefaults: every key must be a string";
        return true;
      }
    }
    if (![NSPropertyListSerialization propertyList:table
                                  isValidForFormat:NSPropertyListBinaryFormat_v1_0]) {
      *error = "registerDefaults: the table contains values that are not storable";
      return true;
    }
    [defaults registerDefaults:(NSDictionary*)table];
    *out = "null";
  }
  // ---- Typed getters ----
  // They **behave differently** from objectForKey:: they apply plist type coercion; for example, if
  // the string "42" was stored, integerForKey: gives 42 while objectForKey: gives "42". So this is
  // not "one thing written two ways", and both stay.
  //
  // The matching typed setters (setInteger:forKey: etc.) are **not exposed**: a JS number is a
  // double, and setInteger: stores the same thing as setObject:@(n); that really would be one thing
  // written two ways. floatForKey: is not exposed for the same reason: JS has no single precision.
  else if ([sel isEqualToString:@"stringForKey:"]) {
    *out = EncodeJSON([defaults stringForKey:key]);
  } else if ([sel isEqualToString:@"integerForKey:"]) {
    *out = EncodeJSON(@([defaults integerForKey:key]));
  } else if ([sel isEqualToString:@"doubleForKey:"]) {
    *out = EncodeJSON(@([defaults doubleForKey:key]));
  } else if ([sel isEqualToString:@"boolForKey:"]) {
    *out = EncodeJSON(@([defaults boolForKey:key]));
  } else if ([sel isEqualToString:@"arrayForKey:"]) {
    *out = EncodeJSON([defaults arrayForKey:key]);
  } else if ([sel isEqualToString:@"dictionaryForKey:"]) {
    *out = EncodeJSON([defaults dictionaryForKey:key]);
  } else if ([sel isEqualToString:@"stringArrayForKey:"]) {
    *out = EncodeJSON([defaults stringArrayForKey:key]);
  } else {
    return false;   // not one I know; hand it back to the main dispatch table
  }
  return true;
}

}  // namespace nacre_bridge
