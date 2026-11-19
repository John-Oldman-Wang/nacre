// NSLocale: the system's preferred languages, the user's region settings, and a locale's formats.
//
// One domain per file. Hand-written: bindgen cannot produce it (this class has no no-argument init,
// and most members are class properties and class methods). The notification for region settings
// changing is not here; it is localechange on application (the notification table in
// NacreRuntime.mm), like significanttimechange.
//
// Not bound: countryCode (Apple plans to deprecate it; same value as regionCode),
// exemplarCharacterSet (NSCharacterSet is not bound), objectForKey: and displayNameForKey:value:
// (values by NSLocaleKey constants, duplicating the properties and localizedStringFor...), the
// componentsFromLocaleIdentifier: pair (to split, use the properties of new NSLocale(id); to join,
// use canonicalLocaleIdentifierFromString:), the Windows locale code pair, initWithCoder:.

#import "NacreBridge.h"

namespace nacre_bridge {

NACRE_ENUM_MAP(LocaleLanguageDirection, NSLocaleLanguageDirection,
               @"unknown": @(NSLocaleLanguageDirectionUnknown),
               @"leftToRight": @(NSLocaleLanguageDirectionLeftToRight),
               @"rightToLeft": @(NSLocaleLanguageDirectionRightToLeft),
               @"topToBottom": @(NSLocaleLanguageDirectionTopToBottom),
               @"bottomToTop": @(NSLocaleLanguageDirectionBottomToTop))

// Nullable strings: nil becomes NSNull (JS null across the bridge); returning nil directly would be
// taken as "not claimed"
static id OrNull(id value) { return value != nil ? value : (id)NSNull.null; }

// String arguments. The JS side has already converted to a string; this only validates
static NSString* StringArg(const NacreArgs& args, NSUInteger i, const char* what,
                           std::string* error) {
  id given = args.value(i);
  if ([given isKindOfClass:NSString.class]) return given;
  *error = std::string(what) + " needs a string";
  return nil;
}

static id ReadLocaleProperty(id object, NSString* key) {
  if (![object isKindOfClass:NSLocale.class]) return nil;
  NSLocale* l = (NSLocale*)object;
  if ([key isEqualToString:@"localeIdentifier"]) return l.localeIdentifier;
  if ([key isEqualToString:@"languageCode"]) return l.languageCode;
  if ([key isEqualToString:@"languageIdentifier"]) return l.languageIdentifier;
  if ([key isEqualToString:@"regionCode"]) return OrNull(l.regionCode);
  if ([key isEqualToString:@"scriptCode"]) return OrNull(l.scriptCode);
  if ([key isEqualToString:@"variantCode"]) return OrNull(l.variantCode);
  if ([key isEqualToString:@"calendarIdentifier"]) return l.calendarIdentifier;
  if ([key isEqualToString:@"collationIdentifier"]) return OrNull(l.collationIdentifier);
  if ([key isEqualToString:@"collatorIdentifier"]) return l.collatorIdentifier;
  if ([key isEqualToString:@"usesMetricSystem"]) return @(l.usesMetricSystem);
  if ([key isEqualToString:@"decimalSeparator"]) return l.decimalSeparator;
  if ([key isEqualToString:@"groupingSeparator"]) return l.groupingSeparator;
  if ([key isEqualToString:@"currencySymbol"]) return l.currencySymbol;
  if ([key isEqualToString:@"currencyCode"]) return OrNull(l.currencyCode);
  if ([key isEqualToString:@"quotationBeginDelimiter"]) return l.quotationBeginDelimiter;
  if ([key isEqualToString:@"quotationEndDelimiter"]) return l.quotationEndDelimiter;
  if ([key isEqualToString:@"alternateQuotationBeginDelimiter"]) {
    return l.alternateQuotationBeginDelimiter;
  }
  if ([key isEqualToString:@"alternateQuotationEndDelimiter"]) {
    return l.alternateQuotationEndDelimiter;
  }
  return nil;
}

// ---- Instance methods: translate a code into its name in this locale's language ----
static bool CallLocale(id object, NSString* sel, const NacreArgs& args, std::string* out,
                       std::string* error) {
  if (![object isKindOfClass:NSLocale.class]) return false;
  NSLocale* l = (NSLocale*)object;
  static NSArray<NSString*>* selectors = @[
    @"localizedStringForLocaleIdentifier:", @"localizedStringForLanguageCode:",
    @"localizedStringForCountryCode:", @"localizedStringForScriptCode:",
    @"localizedStringForVariantCode:", @"localizedStringForCalendarIdentifier:",
    @"localizedStringForCollationIdentifier:", @"localizedStringForCurrencyCode:",
    @"localizedStringForCollatorIdentifier:",
  ];
  if (![selectors containsObject:sel]) return false;
  *out = "null";
  NSString* code = StringArg(args, 0, sel.UTF8String, error);
  if (code == nil) return true;
  NSString* result = nil;
  if ([sel isEqualToString:@"localizedStringForLocaleIdentifier:"]) {
    result = [l localizedStringForLocaleIdentifier:code];
  } else if ([sel isEqualToString:@"localizedStringForLanguageCode:"]) {
    result = [l localizedStringForLanguageCode:code];
  } else if ([sel isEqualToString:@"localizedStringForCountryCode:"]) {
    result = [l localizedStringForCountryCode:code];
  } else if ([sel isEqualToString:@"localizedStringForScriptCode:"]) {
    result = [l localizedStringForScriptCode:code];
  } else if ([sel isEqualToString:@"localizedStringForVariantCode:"]) {
    result = [l localizedStringForVariantCode:code];
  } else if ([sel isEqualToString:@"localizedStringForCalendarIdentifier:"]) {
    result = [l localizedStringForCalendarIdentifier:code];
  } else if ([sel isEqualToString:@"localizedStringForCollationIdentifier:"]) {
    result = [l localizedStringForCollationIdentifier:code];
  } else if ([sel isEqualToString:@"localizedStringForCurrencyCode:"]) {
    result = [l localizedStringForCurrencyCode:code];
  } else {
    result = [l localizedStringForCollatorIdentifier:code];
  }
  *out = EncodeJSON(result);
  return true;
}

// ---- Class properties (objects): the system's three locales ----
static nacre::NativeObjectRef LocaleClassObject(const std::string& className,
                                                const std::string& name) {
  if (className != "NSLocale") return {};
  if (name == "currentLocale") return {NacreKeep(NSLocale.currentLocale), "NSLocale"};
  if (name == "autoupdatingCurrentLocale") {
    return {NacreKeep(NSLocale.autoupdatingCurrentLocale), "NSLocale"};
  }
  if (name == "systemLocale") return {NacreKeep(NSLocale.systemLocale), "NSLocale"};
  return {};
}

// ---- Class methods and class properties (values) ----
static bool LocaleClassCall(const std::string& className, NSString* sel, const NacreArgs& args,
                            std::string* out, std::string* error) {
  if (className != "NSLocale") return false;
  // Class properties that are string arrays go through the no-argument class-method path
  if ([sel isEqualToString:@"preferredLanguages"]) {
    *out = EncodeJSON(NSLocale.preferredLanguages);
    return true;
  }
  if ([sel isEqualToString:@"availableLocaleIdentifiers"]) {
    *out = EncodeJSON(NSLocale.availableLocaleIdentifiers);
    return true;
  }
  if ([sel isEqualToString:@"ISOLanguageCodes"]) {
    *out = EncodeJSON(NSLocale.ISOLanguageCodes);
    return true;
  }
  if ([sel isEqualToString:@"ISOCountryCodes"]) {
    *out = EncodeJSON(NSLocale.ISOCountryCodes);
    return true;
  }
  if ([sel isEqualToString:@"ISOCurrencyCodes"]) {
    *out = EncodeJSON(NSLocale.ISOCurrencyCodes);
    return true;
  }
  if ([sel isEqualToString:@"commonISOCurrencyCodes"]) {
    *out = EncodeJSON(NSLocale.commonISOCurrencyCodes);
    return true;
  }
  if ([sel isEqualToString:@"canonicalLocaleIdentifierFromString:"]) {
    *out = "null";
    NSString* s = StringArg(args, 0, "canonicalLocaleIdentifierFromString", error);
    if (s != nil) *out = EncodeJSON([NSLocale canonicalLocaleIdentifierFromString:s]);
    return true;
  }
  if ([sel isEqualToString:@"canonicalLanguageIdentifierFromString:"]) {
    *out = "null";
    NSString* s = StringArg(args, 0, "canonicalLanguageIdentifierFromString", error);
    if (s != nil) *out = EncodeJSON([NSLocale canonicalLanguageIdentifierFromString:s]);
    return true;
  }
  if ([sel isEqualToString:@"characterDirectionForLanguage:"]) {
    *out = "null";
    NSString* s = StringArg(args, 0, "characterDirectionForLanguage", error);
    if (s != nil) {
      *out = EncodeJSON(NameForLocaleLanguageDirection([NSLocale characterDirectionForLanguage:s]));
    }
    return true;
  }
  if ([sel isEqualToString:@"lineDirectionForLanguage:"]) {
    *out = "null";
    NSString* s = StringArg(args, 0, "lineDirectionForLanguage", error);
    if (s != nil) {
      *out = EncodeJSON(NameForLocaleLanguageDirection([NSLocale lineDirectionForLanguage:s]));
    }
    return true;
  }
  return false;
}

static bool LocaleClassCallObject(const std::string& className, NSString* sel,
                                  const NacreArgs& args, nacre::NativeObjectRef* out,
                                  std::string* error) {
  if (className != "NSLocale" || ![sel isEqualToString:@"localeWithLocaleIdentifier:"]) {
    return false;
  }
  NSString* s = StringArg(args, 0, "localeWithLocaleIdentifier", error);
  if (s != nil) *out = {NacreKeep([NSLocale localeWithLocaleIdentifier:s]), "NSLocale"};
  return true;
}

// ---- Construction: new NSLocale(localeIdentifier) ----
static bool LocaleConstruct(const std::string& className, const NacreArgs& args,
                            nacre::NativeObjectRef* out, std::string* error) {
  if (className != "NSLocale") return false;
  NSString* s = StringArg(args, 0, "NSLocale", error);
  if (s != nil) *out = {NacreKeep([[NSLocale alloc] initWithLocaleIdentifier:s]), className};
  return true;
}

}  // namespace nacre_bridge

@interface NacreLocaleDomain : NSObject
@end
@implementation NacreLocaleDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "locale";
  d.classes = {NSLocale.class};
  d.read = nacre_bridge::ReadLocaleProperty;
  d.call = nacre_bridge::CallLocale;
  d.classObject = nacre_bridge::LocaleClassObject;
  d.classCall = nacre_bridge::LocaleClassCall;
  d.classCallObject = nacre_bridge::LocaleClassCallObject;
  d.construct = nacre_bridge::LocaleConstruct;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
