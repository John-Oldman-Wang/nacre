// NSBundle: the app bundle's paths, finding resources by name, Info.plist, the languages the app
// supports and uses.
// Two class-level font members also live here: UIFont.familyNames and fontNamesForFamilyName:
// ("which fonts are in the bundle and the system" is the same concern as reading what is in the
// bundle).
//
// One domain per file, hand-written (bindgen cannot produce it: there is no usable no-argument
// constructor, and there are many class methods).
//
// Not bound: the code-loading group (load, unload, isLoaded, principalClass, classNamed:,
// preflightAndReturnError:, loadAndReturnError:, executableArchitectures), since iOS cannot load
// code dynamically; the paths of the executable, frameworks and plug-ins; the URL group (URLFor...,
// bundleURL, resourceURL..., which duplicates the path group); allBundles, allFrameworks;
// bundleForClass: (takes a Class); initWithPath:, initWithURL:, bundleWithURL: (use
// bundleWithPath:); the class-method versions of pathForResource:ofType:inDirectory: and
// pathsForResourcesOfType:inDirectory: (the third argument is the bundle path, duplicating the
// instance methods); the on-demand resources preservationPriority pair (deprecated);
// appStoreReceiptURL (deprecated).

#import "NacreBridge.h"

namespace nacre_bridge {

// Nullable values: nil becomes NSNull (JS null across the bridge); returning nil directly would be
// taken as "not claimed"
static id OrNull(id value) { return value != nil ? value : (id)NSNull.null; }

// String arguments. The JS side has already converted to a string; this only validates. Nullable
// arguments: null becomes nil
static bool StringArg(const NacreArgs& args, NSUInteger i, bool nullable, const char* what,
                      NSString** out, std::string* error) {
  id given = args.value(i);
  if ([given isKindOfClass:NSString.class]) {
    *out = given;
    return true;
  }
  if (nullable && (given == nil || given == NSNull.null)) {
    *out = nil;
    return true;
  }
  *error = std::string(what) + (nullable ? " needs a string or null" : " needs a string");
  return false;
}

// String-array arguments. Nullable: null becomes nil
static bool StringArrayArg(const NacreArgs& args, NSUInteger i, bool nullable, const char* what,
                           NSArray<NSString*>** out, std::string* error) {
  id given = args.value(i);
  if (nullable && (given == nil || given == NSNull.null)) {
    *out = nil;
    return true;
  }
  if ([given isKindOfClass:NSArray.class]) {
    for (id item in (NSArray*)given) {
      if (![item isKindOfClass:NSString.class]) {
        *error = std::string(what) + " needs an array of strings";
        return false;
      }
    }
    *out = given;
    return true;
  }
  *error = std::string(what) + " needs an array of strings";
  return false;
}

static id ReadBundleProperty(id object, NSString* key) {
  if (![object isKindOfClass:NSBundle.class]) return nil;
  NSBundle* b = (NSBundle*)object;
  if ([key isEqualToString:@"bundlePath"]) return b.bundlePath;
  if ([key isEqualToString:@"resourcePath"]) return OrNull(b.resourcePath);
  if ([key isEqualToString:@"bundleIdentifier"]) return OrNull(b.bundleIdentifier);
  if ([key isEqualToString:@"infoDictionary"]) return OrNull(b.infoDictionary);
  if ([key isEqualToString:@"localizedInfoDictionary"]) return OrNull(b.localizedInfoDictionary);
  if ([key isEqualToString:@"localizations"]) return b.localizations;
  if ([key isEqualToString:@"preferredLocalizations"]) return b.preferredLocalizations;
  if ([key isEqualToString:@"developmentLocalization"]) return OrNull(b.developmentLocalization);
  return nil;
}

// ---- Instance methods (values) ----
static bool CallBundle(id object, NSString* sel, const NacreArgs& args, std::string* out,
                       std::string* error) {
  if (![object isKindOfClass:NSBundle.class]) return false;
  NSBundle* b = (NSBundle*)object;

  if ([sel isEqualToString:@"objectForInfoDictionaryKey:"]) {
    *out = "null";
    NSString* key = nil;
    if (StringArg(args, 0, false, "objectForInfoDictionaryKey", &key, error)) {
      *out = EncodeJSON([b objectForInfoDictionaryKey:key]);
    }
    return true;
  }

  // pathForResource(name, { ofType, inDirectory, forLocalization }): the JS side picks the selector
  // by which options were given, and the argument count follows the selector
  if ([sel isEqualToString:@"pathForResource:ofType:"] ||
      [sel isEqualToString:@"pathForResource:ofType:inDirectory:"] ||
      [sel isEqualToString:@"pathForResource:ofType:inDirectory:forLocalization:"]) {
    *out = "null";
    NSString *name = nil, *type = nil, *dir = nil, *loc = nil;
    if (!StringArg(args, 0, true, "pathForResource", &name, error)) return true;
    if (!StringArg(args, 1, true, "ofType", &type, error)) return true;
    if (!StringArg(args, 2, true, "inDirectory", &dir, error)) return true;
    if (!StringArg(args, 3, true, "forLocalization", &loc, error)) return true;
    NSString* path = nil;
    if ([sel isEqualToString:@"pathForResource:ofType:"]) {
      path = [b pathForResource:name ofType:type];
    } else if ([sel isEqualToString:@"pathForResource:ofType:inDirectory:"]) {
      path = [b pathForResource:name ofType:type inDirectory:dir];
    } else {
      path = [b pathForResource:name ofType:type inDirectory:dir forLocalization:loc];
    }
    *out = EncodeJSON(path);
    return true;
  }

  if ([sel isEqualToString:@"pathsForResourcesOfType:inDirectory:"] ||
      [sel isEqualToString:@"pathsForResourcesOfType:inDirectory:forLocalization:"]) {
    *out = "[]";
    NSString *type = nil, *dir = nil, *loc = nil;
    if (!StringArg(args, 0, true, "pathsForResourcesOfType", &type, error)) return true;
    if (!StringArg(args, 1, true, "inDirectory", &dir, error)) return true;
    if (!StringArg(args, 2, true, "forLocalization", &loc, error)) return true;
    NSArray<NSString*>* paths =
        [sel isEqualToString:@"pathsForResourcesOfType:inDirectory:"]
            ? [b pathsForResourcesOfType:type inDirectory:dir]
            : [b pathsForResourcesOfType:type inDirectory:dir forLocalization:loc];
    *out = EncodeJSON(paths);
    return true;
  }

  if ([sel isEqualToString:@"localizedStringForKey:value:table:"] ||
      [sel isEqualToString:@"localizedStringForKey:value:table:localizations:"]) {
    *out = "null";
    NSString *key = nil, *value = nil, *table = nil;
    if (!StringArg(args, 0, false, "localizedStringForKey", &key, error)) return true;
    if (!StringArg(args, 1, true, "value", &value, error)) return true;
    if (!StringArg(args, 2, true, "table", &table, error)) return true;
    if ([sel isEqualToString:@"localizedStringForKey:value:table:"]) {
      *out = EncodeJSON([b localizedStringForKey:key value:value table:table]);
      return true;
    }
    NSArray<NSString*>* locs = nil;
    if (!StringArrayArg(args, 3, false, "localizations", &locs, error)) return true;
    *out = EncodeJSON([b localizedStringForKey:key value:value table:table localizations:locs]);
    return true;
  }
  return false;
}

// ---- Instance methods (objects) ----
static bool CallBundleObject(id object, NSString* sel, const NacreArgs& args,
                             nacre::NativeObjectRef* out, std::string* error) {
  if (![object isKindOfClass:NSBundle.class]) return false;
  if (![sel isEqualToString:@"localizedAttributedStringForKey:value:table:"]) return false;
  NSString *key = nil, *value = nil, *table = nil;
  if (!StringArg(args, 0, false, "localizedAttributedStringForKey", &key, error)) return true;
  if (!StringArg(args, 1, true, "value", &value, error)) return true;
  if (!StringArg(args, 2, true, "table", &table, error)) return true;
  NSAttributedString* text =
      [(NSBundle*)object localizedAttributedStringForKey:key value:value table:table];
  *out = {NacreKeep(text), "NSAttributedString"};
  return true;
}

// ---- Class properties (objects): the app's own bundle ----
static nacre::NativeObjectRef BundleClassObject(const std::string& className,
                                                const std::string& name) {
  if (className == "NSBundle" && name == "mainBundle") {
    return {NacreKeep(NSBundle.mainBundle), "NSBundle"};
  }
  return {};
}

// ---- Class methods (objects): get a bundle by path or by identifier ----
static bool BundleClassCallObject(const std::string& className, NSString* sel,
                                  const NacreArgs& args, nacre::NativeObjectRef* out,
                                  std::string* error) {
  if (className != "NSBundle") return false;
  if ([sel isEqualToString:@"bundleWithPath:"]) {
    NSString* path = nil;
    if (StringArg(args, 0, false, "bundleWithPath", &path, error)) {
      NSBundle* b = [NSBundle bundleWithPath:path];
      if (b != nil) *out = {NacreKeep(b), "NSBundle"};
    }
    return true;
  }
  if ([sel isEqualToString:@"bundleWithIdentifier:"]) {
    NSString* identifier = nil;
    if (StringArg(args, 0, false, "bundleWithIdentifier", &identifier, error)) {
      NSBundle* b = [NSBundle bundleWithIdentifier:identifier];
      if (b != nil) *out = {NacreKeep(b), "NSBundle"};
    }
    return true;
  }
  return false;
}

// ---- Class methods and class properties (values) ----
static bool BundleClassCall(const std::string& className, NSString* sel, const NacreArgs& args,
                            std::string* out, std::string* error) {
  if (className == "NSBundle" &&
      ([sel isEqualToString:@"preferredLocalizationsFromArray:"] ||
       [sel isEqualToString:@"preferredLocalizationsFromArray:forPreferences:"])) {
    *out = "[]";
    NSArray<NSString*>* list = nil;
    if (!StringArrayArg(args, 0, false, "preferredLocalizationsFromArray", &list, error)) {
      return true;
    }
    if ([sel isEqualToString:@"preferredLocalizationsFromArray:"]) {
      *out = EncodeJSON([NSBundle preferredLocalizationsFromArray:list]);
      return true;
    }
    NSArray<NSString*>* prefs = nil;
    if (!StringArrayArg(args, 1, true, "forPreferences", &prefs, error)) return true;
    *out = EncodeJSON([NSBundle preferredLocalizationsFromArray:list forPreferences:prefs]);
    return true;
  }
  // Fonts: which ones are in the bundle and the system
  if (className == "UIFont" && [sel isEqualToString:@"familyNames"]) {
    *out = EncodeJSON(UIFont.familyNames);
    return true;
  }
  if (className == "UIFont" && [sel isEqualToString:@"fontNamesForFamilyName:"]) {
    *out = "[]";
    NSString* family = nil;
    if (StringArg(args, 0, false, "fontNamesForFamilyName", &family, error)) {
      *out = EncodeJSON([UIFont fontNamesForFamilyName:family]);
    }
    return true;
  }
  return false;
}

}  // namespace nacre_bridge

@interface NacreBundleDomain : NSObject
@end
@implementation NacreBundleDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "bundle";
  d.classes = {NSBundle.class};
  d.read = nacre_bridge::ReadBundleProperty;
  d.call = nacre_bridge::CallBundle;
  d.callObject = nacre_bridge::CallBundleObject;
  d.classObject = nacre_bridge::BundleClassObject;
  d.classCall = nacre_bridge::BundleClassCall;
  d.classCallObject = nacre_bridge::BundleClassCallObject;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
