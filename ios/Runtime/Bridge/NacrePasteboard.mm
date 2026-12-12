// Pasteboard: UIPasteboard (the system one and the app's own named ones), and the DDMatch family
// its pattern detection hands back.
//
// One domain per file, each entry point returns whether it claims the call. This domain is
// **registered** (the +load at the end of the file, see NacreRegisterDomain in NacreExtension.h);
// the core does not know about it, so every function is static. Events go out through
// NacreEmitEvent….
//
// Reading the content (string, image, items, values, data, detected values) really fetches it:
// when it comes from another app, the system may ask the user first and the call waits for the
// answer. Queries (hasStrings and the like, numberOfItems, pasteboardTypes, changeCount, the
// item-set queries) and detectPatternsForPatterns do not fetch it.
//
// ---- Values ----
// One item mixes strings, numbers, dates, URLs, binary data and native objects, so values cross the
// bridge as tagged trees, in both directions:
//
//   ["s", string]   ["n", number]   ["b", boolean]   ["d", milliseconds since 1970]
//   ["u", absolute URL]   ["a", [tree…]]   ["m", {key: tree}]   ["z"] NSNull
//   ["o", index]    a native object: UIImage, UIColor, NSAttributedString, binary data (a Blob),
//                   a DDMatch
//   ["x", class]    a value of a class not mapped to JS; the JS side leaves it out with a warning
//
// Writing, "o" is the object's position among the call's arguments. Reading, the objects are put
// in a stash and "o" is the position in it; the JS side takes the stash right after with
// nacreTakeStash:. Reading once and taking the objects separately, rather than reading twice:
// a second read could show the paste prompt again, and another process could change the content
// in between. Non-finite numbers cannot go through JSON, so "n" carries them as the strings "NaN",
// "Infinity" and "-Infinity".

#import "NacreBridge.h"

#import <DataDetection/DataDetection.h>
#import <objc/runtime.h>

#include <cmath>
#include <cstring>

// Notification center observer. Holds no JS functions; the pasteboard object holds it through an
// associated object
@interface NacrePasteboardObserver : NSObject
@end

@implementation NacrePasteboardObserver

- (void)pasteboardChanged:(NSNotification*)note {
  UIPasteboard* pasteboard = [note.object isKindOfClass:UIPasteboard.class] ? note.object : nil;
  if (pasteboard == nil) return;
  NSArray* added = note.userInfo[UIPasteboardChangedTypesAddedKey];
  NSArray* removed = note.userInfo[UIPasteboardChangedTypesRemovedKey];
  NSDictionary* fields = @{
    @"typesAdded": [added isKindOfClass:NSArray.class] ? added : @[],
    @"typesRemoved": [removed isKindOfClass:NSArray.class] ? removed : @[],
  };
  nacre_bridge::NacreEmitEventWithJSON(pasteboard, "UIPasteboard", @"change",
                                       @(nacre_bridge::EncodeJSON(fields).c_str()),
                                       "UIPasteboardChangeEvent");
}

- (void)dealloc {
  [NSNotificationCenter.defaultCenter removeObserver:self];
}

@end

static const void* kNacrePasteboardObserverKey = &kNacrePasteboardObserverKey;

namespace nacre_bridge {

// nacre:enum-type PasteboardDetectionPattern = UIPasteboardDetectionPattern
NACRE_STRING_ENUM_MAP(PasteboardDetectionPattern,
                      @[@"probableWebURL", UIPasteboardDetectionPatternProbableWebURL],
                      @[@"probableWebSearch", UIPasteboardDetectionPatternProbableWebSearch],
                      @[@"number", UIPasteboardDetectionPatternNumber],
                      @[@"link", UIPasteboardDetectionPatternLink],
                      @[@"phoneNumber", UIPasteboardDetectionPatternPhoneNumber],
                      @[@"emailAddress", UIPasteboardDetectionPatternEmailAddress],
                      @[@"postalAddress", UIPasteboardDetectionPatternPostalAddress],
                      @[@"calendarEvent", UIPasteboardDetectionPatternCalendarEvent],
                      @[@"shipmentTrackingNumber",
                        UIPasteboardDetectionPatternShipmentTrackingNumber],
                      @[@"flightNumber", UIPasteboardDetectionPatternFlightNumber],
                      @[@"moneyAmount", UIPasteboardDetectionPatternMoneyAmount])

// ---- The stash: native objects of one read, waiting for the JS side to take them ----
// Only touched on the main thread (where JS runs); detection's completion hops there first
static NSMutableDictionary<NSNumber*, NSArray*>* Stash() {
  static NSMutableDictionary<NSNumber*, NSArray*>* stash = [NSMutableDictionary dictionary];
  return stash;
}

static id StashObjects(NSArray* objects) {
  if (objects.count == 0) return NSNull.null;
  static NSInteger next = 0;
  NSNumber* key = @(++next);
  Stash()[key] = [objects copy];
  return key;
}

// The JS class a stashed object is wrapped as. DDMatch's concrete classes may be private
// subclasses; the nearest public one is named
static NSString* StashClassName(id value) {
  if ([value isKindOfClass:UIImage.class]) return @"UIImage";
  if ([value isKindOfClass:UIColor.class]) return @"UIColor";
  if ([value isKindOfClass:NSAttributedString.class]) return @"NSAttributedString";
  if ([value isKindOfClass:NacreBlob.class]) return @"Blob";
  // NSStringFromClass rather than literals: the JS classes have the ObjC names
  for (Class c in @[DDMatchLink.class, DDMatchPhoneNumber.class, DDMatchEmailAddress.class,
                    DDMatchPostalAddress.class, DDMatchCalendarEvent.class,
                    DDMatchShipmentTrackingNumber.class, DDMatchFlightNumber.class,
                    DDMatchMoneyAmount.class, DDMatch.class]) {
    if ([value isKindOfClass:c]) return NSStringFromClass(c);
  }
  return nil;
}

// ---- Reading: native value -> tree ----
static id EncodeTree(id value, NSMutableArray* objects) {
  if (value == nil || value == NSNull.null) return @[@"z"];
  if ([value isKindOfClass:NSString.class]) return @[@"s", value];
  if ([value isKindOfClass:NSNumber.class]) {
    NSNumber* number = value;
    if (CFGetTypeID((__bridge CFTypeRef)number) == CFBooleanGetTypeID()) {
      return @[@"b", number.boolValue ? @YES : @NO];
    }
    const double d = number.doubleValue;
    if (std::isnan(d)) return @[@"n", @"NaN"];
    if (std::isinf(d)) return @[@"n", d > 0 ? @"Infinity" : @"-Infinity"];
    return @[@"n", number];
  }
  if ([value isKindOfClass:NSDate.class]) {
    return @[@"d", @(((NSDate*)value).timeIntervalSince1970 * 1000.0)];
  }
  if ([value isKindOfClass:NSURL.class]) return @[@"u", ((NSURL*)value).absoluteString ?: @""];
  if ([value isKindOfClass:NSData.class]) {
    NacreBlob* blob = [NacreBlob new];
    blob.data = value;
    blob.type = @"";
    [objects addObject:blob];
    return @[@"o", @(objects.count - 1)];
  }
  if ([value isKindOfClass:NSAttributedString.class]) {
    // Mutable ones are copied: what is handed out must not change under JS
    [objects addObject:[value isKindOfClass:NSMutableAttributedString.class] ? [value copy] : value];
    return @[@"o", @(objects.count - 1)];
  }
  if (StashClassName(value) != nil) {
    [objects addObject:value];
    return @[@"o", @(objects.count - 1)];
  }
  if ([value isKindOfClass:NSArray.class]) {
    NSMutableArray* list = [NSMutableArray array];
    for (id element in (NSArray*)value) [list addObject:EncodeTree(element, objects)];
    return @[@"a", list];
  }
  if ([value isKindOfClass:NSDictionary.class]) {
    NSMutableDictionary* map = [NSMutableDictionary dictionary];
    [(NSDictionary*)value enumerateKeysAndObjectsUsingBlock:^(id key, id member, BOOL*) {
      NSString* name = [key isKindOfClass:NSString.class] ? key : [key description];
      map[name] = EncodeTree(member, objects);
    }];
    return @[@"m", map];
  }
  return @[@"x", NSStringFromClass([value class]) ?: @"?"];
}

// {tree, stash}: the JSON a read returns. stash is null when there are no native objects
static std::string EncodeRead(id value) {
  NSMutableArray* objects = [NSMutableArray array];
  id tree = EncodeTree(value, objects);
  return EncodeJSON(@{@"tree": tree, @"stash": StashObjects(objects)});
}

// -[UIPasteboard items] returns plist values (NSNumber, NSDate, NSArray, NSDictionary) stored under
// non-system UTIs as binary plist NSData ("bplist00"), whereas valueForPasteboardType: decodes
// them. Decode binary plist members before building the JS tree (dataForPasteboardType: skips this).
static id DecodeItemMemberIfPlist(id value) {
  if (![value isKindOfClass:NSData.class]) return value;
  NSData* data = value;
  if (data.length < 8 || std::memcmp(data.bytes, "bplist00", 8) != 0) return value;
  id decoded = [NSPropertyListSerialization propertyListWithData:data
                                                           options:NSPropertyListImmutable
                                                            format:nullptr
                                                             error:nil];
  return decoded ?: value;
}

static std::string EncodePasteboardItems(NSArray<NSDictionary<NSString*, id>*>* items) {
  NSMutableArray* resolvedItems = [NSMutableArray arrayWithCapacity:items.count];
  for (id entry in items) {
    if (![entry isKindOfClass:NSDictionary.class]) {
      [resolvedItems addObject:entry];
      continue;
    }
    NSMutableDictionary* resolved =
        [NSMutableDictionary dictionaryWithCapacity:((NSDictionary*)entry).count];
    [(NSDictionary*)entry enumerateKeysAndObjectsUsingBlock:^(id key, id member, BOOL*) {
      resolved[key] = DecodeItemMemberIfPlist(member);
    }];
    [resolvedItems addObject:resolved];
  }
  return EncodeRead(resolvedItems);
}

// ---- Writing: tree -> native value ----
// The JS side has already checked the values and thrown DataCloneError with a path; what fails here
// is a tree the built-in script itself got wrong, so the message is plain
static id DecodeTree(id tree, const NacreArgs& args, BOOL top, std::string* error) {
  NSArray* node = [tree isKindOfClass:NSArray.class] ? tree : nil;
  NSString* tag = node.count > 0 && [node[0] isKindOfClass:NSString.class] ? node[0] : nil;
  id body = node.count > 1 ? node[1] : nil;
  if ([tag isEqualToString:@"s"] && [body isKindOfClass:NSString.class]) return body;
  if ([tag isEqualToString:@"n"]) {
    if (!RequireNumber(body, @"pasteboard value", error)) return nil;
    return body;
  }
  if ([tag isEqualToString:@"b"]) {
    if (!RequireBool(body, @"pasteboard value", error)) return nil;
    return ((NSNumber*)body).boolValue ? @YES : @NO;
  }
  if ([tag isEqualToString:@"d"]) {
    if (!RequireNumber(body, @"pasteboard date", error)) return nil;
    return [NSDate dateWithTimeIntervalSince1970:((NSNumber*)body).doubleValue / 1000.0];
  }
  if ([tag isEqualToString:@"u"] && top && [body isKindOfClass:NSString.class]) {
    NSURL* url = [NSURL URLWithString:body encodingInvalidCharacters:NO];
    if (url == nil) {
      *error = std::string("\"") + ((NSString*)body).UTF8String + "\" is not a valid URL";
      return nil;
    }
    return url;
  }
  if ([tag isEqualToString:@"o"]) {
    if (!RequireInteger(body, @"pasteboard object index", error)) return nil;
    const NSInteger index = ((NSNumber*)body).integerValue;
    id object = index >= 0 ? args.object((size_t)index) : nil;
    if ([object isKindOfClass:NacreBlob.class]) return ((NacreBlob*)object).data;
    if (top && ([object isKindOfClass:UIImage.class] || [object isKindOfClass:UIColor.class] ||
                [object isKindOfClass:NSAttributedString.class])) {
      return [object isKindOfClass:NSMutableAttributedString.class] ? [object copy] : object;
    }
    *error = top ? "a pasteboard value must be a property list value, a URL, a UIImage, a UIColor "
                   "or an NSAttributedString"
                 : "only property list values can be nested in a pasteboard value";
    return nil;
  }
  if ([tag isEqualToString:@"a"] && [body isKindOfClass:NSArray.class]) {
    NSMutableArray* list = [NSMutableArray array];
    for (id element in (NSArray*)body) {
      id decoded = DecodeTree(element, args, NO, error);
      if (decoded == nil) return nil;
      [list addObject:decoded];
    }
    return list;
  }
  if ([tag isEqualToString:@"m"] && [body isKindOfClass:NSDictionary.class]) {
    NSMutableDictionary* map = [NSMutableDictionary dictionary];
    for (NSString* key in (NSDictionary*)body) {
      id decoded = DecodeTree(((NSDictionary*)body)[key], args, NO, error);
      if (decoded == nil) return nil;
      map[key] = decoded;
    }
    return map;
  }
  if (error->empty()) *error = "malformed pasteboard value";
  return nil;
}

// Items: [{type: tree}]. The key "automatic" is UIPasteboardTypeAutomatic: the system picks the
// types from the value (an image becomes PNG and JPEG and so on)
static NSArray<NSDictionary<NSString*, id>*>* DecodeItems(id value, const NacreArgs& args,
                                                          std::string* error) {
  if (![value isKindOfClass:NSArray.class]) {
    *error = "items must be an array of objects";
    return nil;
  }
  NSMutableArray* items = [NSMutableArray array];
  for (id item in (NSArray*)value) {
    if (![item isKindOfClass:NSDictionary.class]) {
      *error = "each item must be an object whose keys are types";
      return nil;
    }
    NSMutableDictionary* out = [NSMutableDictionary dictionary];
    for (NSString* type in (NSDictionary*)item) {
      if (![type isKindOfClass:NSString.class] || type.length == 0) {
        *error = "an item's type must be a non-empty string";
        return nil;
      }
      id decoded = DecodeTree(((NSDictionary*)item)[type], args, YES, error);
      if (decoded == nil) return nil;
      out[[type isEqualToString:@"automatic"] ? UIPasteboardTypeAutomatic : type] = decoded;
    }
    [items addObject:out];
  }
  return items;
}

// A type name: the JS side has converted it to a string
static NSString* TypeArg(id value, std::string* error) {
  if (![value isKindOfClass:NSString.class]) {
    *error = "the pasteboard type must be a string";
    return nil;
  }
  return value;
}

static NSArray<NSString*>* TypesArg(id value, std::string* error) {
  if (![value isKindOfClass:NSArray.class]) {
    *error = "pasteboard types must be an array of strings";
    return nil;
  }
  for (id type in (NSArray*)value) {
    if (![type isKindOfClass:NSString.class]) {
      *error = "pasteboard types must be an array of strings";
      return nil;
    }
  }
  return value;
}

// An item set: null is every item; otherwise indexes, each within the pasteboard's items. Out of
// range is a RangeError here rather than UIKit's exception, and *ok tells "null" from a failure
static NSIndexSet* ItemSetArg(UIPasteboard* pasteboard, id value, bool* ok, std::string* error) {
  *ok = false;
  if (value == nil || value == NSNull.null) {
    *ok = true;
    return nil;
  }
  if (![value isKindOfClass:NSArray.class]) {
    *error = "inItemSet must be an array of indexes or null";
    return nil;
  }
  const NSInteger count = pasteboard.numberOfItems;
  NSMutableIndexSet* set = [NSMutableIndexSet indexSet];
  for (id element in (NSArray*)value) {
    if (!RequireInteger(element, @"an item index", error)) return nil;
    const NSInteger index = ((NSNumber*)element).integerValue;
    if (index < 0 || index >= count) {
      *error = NacreNamedError(
          @"RangeError",
          [NSString stringWithFormat:@"item index %ld is out of range: the pasteboard has %ld "
                                     @"item%@",
                                     (long)index, (long)count, count == 1 ? @"" : @"s"]);
      return nil;
    }
    [set addIndex:(NSUInteger)index];
  }
  *ok = true;
  return set;
}

static NSArray<NSNumber*>* IndexesOf(NSIndexSet* set) {
  NSMutableArray* list = [NSMutableArray array];
  [set enumerateIndexesUsingBlock:^(NSUInteger i, BOOL*) { [list addObject:@(i)]; }];
  return list;
}

static NSSet<UIPasteboardDetectionPattern>* PatternsArg(id value, std::string* error) {
  if (![value isKindOfClass:NSArray.class]) {
    *error = "patterns must be an array of pattern names";
    return nil;
  }
  NSMutableSet* set = [NSMutableSet set];
  for (id name in (NSArray*)value) {
    NSString* pattern = PasteboardDetectionPatternFromName(name);
    if (pattern == nil) {
      *error = EnumError(@"pattern", name, NamesForPasteboardDetectionPattern());
      return nil;
    }
    [set addObject:pattern];
  }
  return set;
}

static NSArray<NSString*>* PatternNames(NSSet<UIPasteboardDetectionPattern>* patterns) {
  NSMutableArray* names = [NSMutableArray array];
  for (NSString* pattern in patterns) {
    NSString* name = NameForPasteboardDetectionPattern(pattern);
    if (name != nil) [names addObject:name];
  }
  // A set has no order; sorted so that the same answer always reads the same
  [names sortUsingSelector:@selector(compare:)];
  return names;
}

static NSDictionary* DetectedValuesByName(NSDictionary<UIPasteboardDetectionPattern, id>* values) {
  NSMutableDictionary* out = [NSMutableDictionary dictionary];
  [values enumerateKeysAndObjectsUsingBlock:^(NSString* pattern, id value, BOOL*) {
    NSString* name = NameForPasteboardDetectionPattern(pattern);
    if (name != nil) out[name] = value;
  }];
  return out;
}

// ---- Class level ----
// The system singleton: UIPasteboard.generalPasteboard
static nacre::NativeObjectRef PasteboardClassObject(const std::string& className,
                                                    const std::string& name) {
  if (className == "UIPasteboard" && name == "generalPasteboard") {
    return {NacreKeep(UIPasteboard.generalPasteboard), "UIPasteboard"};
  }
  return {};
}

static bool PasteboardClassCallObject(const std::string& className, NSString* sel,
                                      const NacreArgs& args, nacre::NativeObjectRef* out,
                                      std::string* error) {
  if (className != "UIPasteboard") return false;
  if ([sel isEqualToString:@"pasteboardWithName:create:"]) {
    NSString* name = TypeArg(args.value(0), error);
    if (name == nil) {
      *error = "the pasteboard name must be a string";
      return true;
    }
    const BOOL create = NACRE_BOOL(args.value(1), @"create");
    UIPasteboard* pasteboard = [UIPasteboard pasteboardWithName:name create:create];
    *out = {NacreKeep(pasteboard), "UIPasteboard"};
    return true;
  }
  if ([sel isEqualToString:@"pasteboardWithUniqueName"]) {
    *out = {NacreKeep(UIPasteboard.pasteboardWithUniqueName), "UIPasteboard"};
    return true;
  }
  return false;
}

static bool PasteboardClassCall(const std::string& className, NSString* sel,
                                const NacreArgs& args, std::string* out, std::string* error) {
  if (className != "UIPasteboard") return false;
  if ([sel isEqualToString:@"removePasteboardWithName:"]) {
    NSString* name = TypeArg(args.value(0), error);
    if (name == nil) {
      *error = "the pasteboard name must be a string";
      return true;
    }
    [UIPasteboard removePasteboardWithName:name];
    *out = "null";
    return true;
  }
  return false;
}

// ---- Properties ----
static id ReadDDMatchProperty(id object, NSString* key) {
  if (![object isKindOfClass:DDMatch.class]) return nil;
  if ([key isEqualToString:@"matchedString"]) return ((DDMatch*)object).matchedString ?: @"";
  if ([object isKindOfClass:DDMatchLink.class]) {
    if ([key isEqualToString:@"URL"]) return ((DDMatchLink*)object).URL.absoluteString ?: @"";
  }
  if ([object isKindOfClass:DDMatchPhoneNumber.class]) {
    DDMatchPhoneNumber* match = object;
    if ([key isEqualToString:@"phoneNumber"]) return match.phoneNumber ?: @"";
    if ([key isEqualToString:@"label"]) return match.label ?: (id)NSNull.null;
  }
  if ([object isKindOfClass:DDMatchEmailAddress.class]) {
    DDMatchEmailAddress* match = object;
    if ([key isEqualToString:@"emailAddress"]) return match.emailAddress ?: @"";
    if ([key isEqualToString:@"label"]) return match.label ?: (id)NSNull.null;
  }
  if ([object isKindOfClass:DDMatchPostalAddress.class]) {
    DDMatchPostalAddress* match = object;
    if ([key isEqualToString:@"street"]) return match.street ?: (id)NSNull.null;
    if ([key isEqualToString:@"city"]) return match.city ?: (id)NSNull.null;
    if ([key isEqualToString:@"state"]) return match.state ?: (id)NSNull.null;
    if ([key isEqualToString:@"postalCode"]) return match.postalCode ?: (id)NSNull.null;
    if ([key isEqualToString:@"country"]) return match.country ?: (id)NSNull.null;
  }
  if ([object isKindOfClass:DDMatchCalendarEvent.class]) {
    DDMatchCalendarEvent* match = object;
    // Dates cross as milliseconds since 1970, time zones as their identifiers
    if ([key isEqualToString:@"isAllDay"]) return @(match.isAllDay);
    if ([key isEqualToString:@"startDate"]) {
      return match.startDate != nil ? @(match.startDate.timeIntervalSince1970 * 1000.0)
                                    : (id)NSNull.null;
    }
    if ([key isEqualToString:@"startTimeZone"]) return match.startTimeZone.name ?: (id)NSNull.null;
    if ([key isEqualToString:@"endDate"]) {
      return match.endDate != nil ? @(match.endDate.timeIntervalSince1970 * 1000.0)
                                  : (id)NSNull.null;
    }
    if ([key isEqualToString:@"endTimeZone"]) return match.endTimeZone.name ?: (id)NSNull.null;
  }
  if ([object isKindOfClass:DDMatchShipmentTrackingNumber.class]) {
    DDMatchShipmentTrackingNumber* match = object;
    if ([key isEqualToString:@"carrier"]) return match.carrier ?: @"";
    if ([key isEqualToString:@"trackingNumber"]) return match.trackingNumber ?: @"";
  }
  if ([object isKindOfClass:DDMatchFlightNumber.class]) {
    DDMatchFlightNumber* match = object;
    if ([key isEqualToString:@"airline"]) return match.airline ?: @"";
    if ([key isEqualToString:@"flightNumber"]) return match.flightNumber ?: @"";
  }
  if ([object isKindOfClass:DDMatchMoneyAmount.class]) {
    DDMatchMoneyAmount* match = object;
    if ([key isEqualToString:@"currency"]) return match.currency ?: @"";
    if ([key isEqualToString:@"amount"]) return @(match.amount);
  }
  return nil;
}

static NSArray<NSString*>* URLStrings(NSArray<NSURL*>* urls) {
  if (urls == nil) return nil;
  NSMutableArray* list = [NSMutableArray array];
  for (NSURL* url in urls) [list addObject:url.absoluteString ?: @""];
  return list;
}

static id ReadPasteboardProperty(id object, NSString* key) {
  if ([object isKindOfClass:DDMatch.class]) return ReadDDMatchProperty(object, key);
  if (![object isKindOfClass:UIPasteboard.class]) return nil;
  UIPasteboard* pasteboard = (UIPasteboard*)object;
  // string, strings, URL and URLs fetch the content (the paste prompt, see the top of the file);
  // the rest are queries
  if ([key isEqualToString:@"string"]) return pasteboard.string ?: (id)NSNull.null;
  if ([key isEqualToString:@"strings"]) return pasteboard.strings ?: (id)NSNull.null;
  if ([key isEqualToString:@"URL"]) return pasteboard.URL.absoluteString ?: (id)NSNull.null;
  if ([key isEqualToString:@"URLs"]) return URLStrings(pasteboard.URLs) ?: (id)NSNull.null;
  if ([key isEqualToString:@"hasStrings"]) return @(pasteboard.hasStrings);
  if ([key isEqualToString:@"hasURLs"]) return @(pasteboard.hasURLs);
  if ([key isEqualToString:@"hasImages"]) return @(pasteboard.hasImages);
  if ([key isEqualToString:@"hasColors"]) return @(pasteboard.hasColors);
  if ([key isEqualToString:@"changeCount"]) return @(pasteboard.changeCount);
  if ([key isEqualToString:@"numberOfItems"]) return @(pasteboard.numberOfItems);
  if ([key isEqualToString:@"pasteboardTypes"]) return pasteboard.pasteboardTypes ?: @[];
  if ([key isEqualToString:@"name"]) return pasteboard.name ?: @"";
  if ([key isEqualToString:@"isPersistent"]) return @(pasteboard.isPersistent);
  return nil;
}

static BOOL WritePasteboardProperty(id object, NSString* key, id value, std::string* error) {
  if (![object isKindOfClass:UIPasteboard.class]) return NO;
  UIPasteboard* pasteboard = (UIPasteboard*)object;
  // The JS side has converted the values (strings, URLs normalized by URL); null decodes to nil.
  // Writing nil is passed to UIKit as is: these properties are nullable, and what nil does is
  // UIKit's call
  if ([key isEqualToString:@"string"]) {
    if (value != nil && ![value isKindOfClass:NSString.class]) {
      *error = "string must be a string or null";
      return YES;
    }
    pasteboard.string = value;
    return YES;
  }
  if ([key isEqualToString:@"strings"]) {
    if (value != nil && TypesArg(value, error) == nil) {
      *error = "strings must be an array of strings or null";
      return YES;
    }
    pasteboard.strings = value;
    return YES;
  }
  if ([key isEqualToString:@"URL"]) {
    if (value == nil) {
      pasteboard.URL = nil;
      return YES;
    }
    NSURL* url = [value isKindOfClass:NSString.class]
                     ? [NSURL URLWithString:value encodingInvalidCharacters:NO] : nil;
    if (url == nil) {
      *error = "URL must be a valid absolute URL or null";
      return YES;
    }
    pasteboard.URL = url;
    return YES;
  }
  if ([key isEqualToString:@"URLs"]) {
    if (value == nil) {
      pasteboard.URLs = nil;
      return YES;
    }
    NSMutableArray<NSURL*>* urls = [NSMutableArray array];
    for (id text in [value isKindOfClass:NSArray.class] ? (NSArray*)value : @[NSNull.null]) {
      NSURL* url = [text isKindOfClass:NSString.class]
                       ? [NSURL URLWithString:text encodingInvalidCharacters:NO] : nil;
      if (url == nil) {
        *error = "URLs must be an array of valid absolute URLs or null";
        return YES;
      }
      [urls addObject:url];
    }
    pasteboard.URLs = urls;
    return YES;
  }
  return NO;
}

// Images and colors read back are new objects decoded from the pasteboard, not the ones written
static nacre::NativeObjectRef ReadPasteboardObjectProperty(id object, const std::string& name) {
  if (![object isKindOfClass:UIPasteboard.class]) return {};
  UIPasteboard* pasteboard = (UIPasteboard*)object;
  if (name == "image") return {NacreKeep(pasteboard.image), "UIImage"};
  if (name == "color") return {NacreKeep(pasteboard.color), "UIColor"};
  return {};
}

static bool WritePasteboardObjectProperty(id object, const std::string& name, id value,
                                          std::string* error) {
  if (![object isKindOfClass:UIPasteboard.class]) return false;
  UIPasteboard* pasteboard = (UIPasteboard*)object;
  // The pasteboard copies (the properties are copy), so nothing here holds the argument afterwards
  if (name == "image") {
    if (value != nil && ![value isKindOfClass:UIImage.class]) {
      *error = "image must be a UIImage or null";
      return true;
    }
    pasteboard.image = value;
    return true;
  }
  if (name == "color") {
    if (value != nil && ![value isKindOfClass:UIColor.class]) {
      *error = "color must be a UIColor or null";
      return true;
    }
    pasteboard.color = value;
    return true;
  }
  return false;
}

// nil (nothing of that kind) and an empty array both read as empty; the JS side turns it into null
static void ReadPasteboardObjectArray(id object, const std::string& name,
                                      std::vector<nacre::NativeObjectRef>& refs) {
  if (![object isKindOfClass:UIPasteboard.class]) return;
  UIPasteboard* pasteboard = (UIPasteboard*)object;
  if (name == "images") {
    for (UIImage* image in pasteboard.images) refs.push_back({NacreKeep(image), "UIImage"});
  } else if (name == "colors") {
    for (UIColor* color in pasteboard.colors) refs.push_back({NacreKeep(color), "UIColor"});
  }
}

static bool WritePasteboardObjectArray(id object, const std::string& name,
                                       const std::vector<void*>& values, std::string* error) {
  if (![object isKindOfClass:UIPasteboard.class]) return false;
  UIPasteboard* pasteboard = (UIPasteboard*)object;
  if (name != "images" && name != "colors") return false;
  const bool images = name == "images";
  Class expected = images ? UIImage.class : UIColor.class;
  NSMutableArray* list = [NSMutableArray array];
  for (void* ptr : values) {
    id value = (__bridge id)ptr;
    if (![value isKindOfClass:expected]) {
      *error = images ? "images must be an array of UIImage or null"
                      : "colors must be an array of UIColor or null";
      return true;
    }
    [list addObject:value];
  }
  // An empty array clears, the same as null
  if (images) {
    pasteboard.images = list.count > 0 ? list : nil;
  } else {
    pasteboard.colors = list.count > 0 ? list : nil;
  }
  return true;
}

// ---- Methods ----
static bool PasteboardCall(id object, NSString* sel, const NacreArgs& args, std::string* out,
                           std::string* error) {
  if (![object isKindOfClass:UIPasteboard.class]) return false;
  UIPasteboard* pasteboard = (UIPasteboard*)object;
  *out = "null";
  // The items property: read with the stash, written as a tree
  if ([sel isEqualToString:@"nacreItems"]) {
    *out = EncodePasteboardItems(pasteboard.items ?: @[]);
    return true;
  }
  if ([sel isEqualToString:@"setItems:"]) {
    NSArray* items = DecodeItems(args.value(0), args, error);
    if (items != nil) pasteboard.items = items;
    return true;
  }
  if ([sel isEqualToString:@"setItems:options:"]) {
    NSArray* items = DecodeItems(args.value(0), args, error);
    if (items == nil) return true;
    NSMutableDictionary<UIPasteboardOption, id>* options = [NSMutableDictionary dictionary];
    id expiration = args.value(1);
    if (expiration != nil && expiration != NSNull.null) {
      const double ms = NACRE_NUM(expiration, @"expirationDate");
      options[UIPasteboardOptionExpirationDate] = [NSDate dateWithTimeIntervalSince1970:ms / 1000.0];
    }
    if (NACRE_BOOL(args.value(2), @"localOnly")) options[UIPasteboardOptionLocalOnly] = @YES;
    [pasteboard setItems:items options:options];
    return true;
  }
  if ([sel isEqualToString:@"addItems:"]) {
    NSArray* items = DecodeItems(args.value(0), args, error);
    if (items != nil) [pasteboard addItems:items];
    return true;
  }
  if ([sel isEqualToString:@"setValue:forPasteboardType:"]) {
    NSString* type = TypeArg(args.value(1), error);
    if (type == nil) return true;
    id value = DecodeTree(args.value(0), args, YES, error);
    if (value != nil) [pasteboard setValue:value forPasteboardType:type];
    return true;
  }
  // nacre:ownership-exempt setData:forPasteboardType: — the pasteboard copies the bytes; nothing holds the Blob afterwards
  if ([sel isEqualToString:@"setData:forPasteboardType:"]) {
    NSString* type = TypeArg(args.value(1), error);
    if (type == nil) return true;
    id blob = args.object(0);
    if (![blob isKindOfClass:NacreBlob.class]) {
      *error = "setData needs a Blob";
      return true;
    }
    [pasteboard setData:((NacreBlob*)blob).data forPasteboardType:type];
    return true;
  }
  if ([sel isEqualToString:@"valueForPasteboardType:"]) {
    NSString* type = TypeArg(args.value(0), error);
    if (type == nil) return true;
    *out = EncodeRead(DecodeItemMemberIfPlist([pasteboard valueForPasteboardType:type]));
    return true;
  }
  if ([sel isEqualToString:@"valuesForPasteboardType:inItemSet:"]) {
    NSString* type = TypeArg(args.value(0), error);
    if (type == nil) return true;
    bool ok;
    NSIndexSet* set = ItemSetArg(pasteboard, args.value(1), &ok, error);
    if (!ok) return true;
    NSArray* rawValues = [pasteboard valuesForPasteboardType:type inItemSet:set];
    NSMutableArray* resolved = nil;
    if (rawValues != nil) {
      resolved = [NSMutableArray arrayWithCapacity:rawValues.count];
      for (id itemValue in rawValues) [resolved addObject:DecodeItemMemberIfPlist(itemValue)];
    }
    *out = EncodeRead(resolved);
    return true;
  }
  if ([sel isEqualToString:@"dataForPasteboardType:inItemSet:"]) {
    NSString* type = TypeArg(args.value(0), error);
    if (type == nil) return true;
    bool ok;
    NSIndexSet* set = ItemSetArg(pasteboard, args.value(1), &ok, error);
    if (!ok) return true;
    *out = EncodeRead([pasteboard dataForPasteboardType:type inItemSet:set]);
    return true;
  }
  if ([sel isEqualToString:@"containsPasteboardTypes:"]) {
    NSArray* types = TypesArg(args.value(0), error);
    if (types == nil) return true;
    *out = [pasteboard containsPasteboardTypes:types] ? "true" : "false";
    return true;
  }
  if ([sel isEqualToString:@"containsPasteboardTypes:inItemSet:"]) {
    NSArray* types = TypesArg(args.value(0), error);
    if (types == nil) return true;
    bool ok;
    NSIndexSet* set = ItemSetArg(pasteboard, args.value(1), &ok, error);
    if (!ok) return true;
    *out = [pasteboard containsPasteboardTypes:types inItemSet:set] ? "true" : "false";
    return true;
  }
  if ([sel isEqualToString:@"pasteboardTypesForItemSet:"]) {
    bool ok;
    NSIndexSet* set = ItemSetArg(pasteboard, args.value(0), &ok, error);
    if (!ok) return true;
    *out = EncodeJSON([pasteboard pasteboardTypesForItemSet:set] ?: (id)NSNull.null);
    return true;
  }
  if ([sel isEqualToString:@"itemSetWithPasteboardTypes:"]) {
    NSArray* types = TypesArg(args.value(0), error);
    if (types == nil) return true;
    NSIndexSet* set = [pasteboard itemSetWithPasteboardTypes:types];
    *out = EncodeJSON((set != nil && set.count > 0) ? IndexesOf(set) : (id)NSNull.null);
    return true;
  }
  // Detection checks its arguments here first, so that a misspelled pattern or an index out of
  // range throws on the spot instead of becoming a rejected promise
  if ([sel isEqualToString:@"nacreCheckPatterns:inItemSet:"]) {
    if (PatternsArg(args.value(0), error) == nil) return true;
    bool ok;
    ItemSetArg(pasteboard, args.value(1), &ok, error);
    return true;
  }
  return false;
}

static bool PasteboardCallObject(id object, NSString* sel, const NacreArgs& args,
                                 nacre::NativeObjectRef* out, std::string* error) {
  if (![object isKindOfClass:UIPasteboard.class]) return false;
  UIPasteboard* pasteboard = (UIPasteboard*)object;
  if ([sel isEqualToString:@"dataForPasteboardType:"]) {
    NSString* type = TypeArg(args.value(0), error);
    if (type == nil) return true;
    NSData* data = [pasteboard dataForPasteboardType:type];
    if (data == nil) return true;
    NacreBlob* blob = [NacreBlob new];
    blob.data = data;
    blob.type = @"";
    *out = {NacreKeep(blob), "Blob"};
    return true;
  }
  return false;
}

// The objects of one read, taken once: the stash entry is removed
static bool PasteboardCallObjectArray(id object, NSString* sel, const NacreArgs& args,
                                      std::vector<nacre::NativeObjectRef>* out,
                                      std::string* error) {
  if (![object isKindOfClass:UIPasteboard.class]) return false;
  if ([sel isEqualToString:@"nacreTakeStash:"]) {
    if (!RequireInteger(args.value(0), @"stash", error)) return true;
    NSNumber* key = @(((NSNumber*)args.value(0)).integerValue);
    NSArray* objects = Stash()[key];
    [Stash() removeObjectForKey:key];
    for (id value in objects) {
      NSString* className = StashClassName(value) ?: @"NSObject";
      out->push_back({NacreKeep(value), className.UTF8String});
    }
    return true;
  }
  return false;
}

static NacreAsyncResult* DetectionFailed(NSError* error) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = @"NSError";
  r.errorMessage = error.localizedDescription ?: @"pattern detection failed";
  r.errorCode = error.code;
  r.errorDomain = error.domain ?: @"";
  return r;
}

static NacreAsyncResult* DetectionArgumentError(const std::string& message) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = @"TypeError";
  r.errorMessage = @(message.c_str());
  return r;
}

// Detection. The completion may come on another queue; it hops to the main thread before touching
// the stash. Patterns come back as names (sorted), values as a read: {tree, stash}
static bool PasteboardCallAsync(id object, const std::string& name, const std::string& argsJSON,
                                const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if (![object isKindOfClass:UIPasteboard.class]) return false;
  const bool patterns = name == "detectPatternsForPatterns:" ||
                        name == "detectPatternsForPatterns:inItemSet:";
  const bool values = name == "detectValuesForPatterns:" ||
                      name == "detectValuesForPatterns:inItemSet:";
  if (!patterns && !values) return false;
  UIPasteboard* pasteboard = (UIPasteboard*)object;
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  std::string error;
  NSSet* wanted = PatternsArg(args.count > 0 ? args[0] : nil, &error);
  if (wanted == nil) {
    done(DetectionArgumentError(error));
    return true;
  }
  const bool perItem = name.find("inItemSet:") != std::string::npos;
  NSIndexSet* set = nil;
  if (perItem) {
    bool ok;
    set = ItemSetArg(pasteboard, args.count > 1 ? args[1] : nil, &ok, &error);
    if (!ok) {
      done(DetectionArgumentError(error));
      return true;
    }
  }
  auto finish = ^(id result, NSError* failure, bool encodeValues) {
    dispatch_async(dispatch_get_main_queue(), ^{
      if (failure != nil) {
        done(DetectionFailed(failure));
        return;
      }
      NacreAsyncResult* r = [NacreAsyncResult new];
      if (encodeValues) {
        NSMutableArray* objects = [NSMutableArray array];
        id tree = EncodeTree(result ?: (id)NSNull.null, objects);
        r.json = @{@"tree": tree, @"stash": StashObjects(objects)};
      } else {
        r.json = result ?: (id)NSNull.null;
      }
      done(r);
    });
  };
  if (patterns && !perItem) {
    [pasteboard detectPatternsForPatterns:wanted
                        completionHandler:^(NSSet* found, NSError* failure) {
                          finish(found != nil ? PatternNames(found) : nil, failure, false);
                        }];
  } else if (patterns) {
    [pasteboard detectPatternsForPatterns:wanted
                                inItemSet:set
                        completionHandler:^(NSArray<NSSet*>* found, NSError* failure) {
                          NSMutableArray* list = nil;
                          if (found != nil) {
                            list = [NSMutableArray array];
                            for (NSSet* one in found) [list addObject:PatternNames(one)];
                          }
                          finish(list, failure, false);
                        }];
  } else if (!perItem) {
    [pasteboard detectValuesForPatterns:wanted
                      completionHandler:^(NSDictionary* found, NSError* failure) {
                        finish(found != nil ? DetectedValuesByName(found) : nil, failure, true);
                      }];
  } else {
    [pasteboard detectValuesForPatterns:wanted
                              inItemSet:set
                      completionHandler:^(NSArray<NSDictionary*>* found, NSError* failure) {
                        NSMutableArray* list = nil;
                        if (found != nil) {
                          list = [NSMutableArray array];
                          for (NSDictionary* one in found) {
                            [list addObject:DetectedValuesByName(one)];
                          }
                        }
                        finish(list, failure, true);
                      }];
  }
  return true;
}

// ---- Subscription ----
// Only one event: change. Lazy: registered with the notification center only while there are
// listeners
static NacreSubscribed PasteboardSetSubscription(id object, NSString* type, BOOL on,
                                                 std::string* error) {
  if (![object isKindOfClass:UIPasteboard.class]) return false;
  UIPasteboard* pasteboard = (UIPasteboard*)object;
  if (![type isEqualToString:@"change"]) {
    return NacreSubscribed::UnknownEvent;
  }
  NacrePasteboardObserver* observer =
      objc_getAssociatedObject(pasteboard, kNacrePasteboardObserverKey);
  if (on) {
    if (observer != nil) return true;
    observer = [NacrePasteboardObserver new];
    objc_setAssociatedObject(pasteboard, kNacrePasteboardObserverKey, observer,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    // Filter by sender: the notification's object is the pasteboard that changed
    [NSNotificationCenter.defaultCenter addObserver:observer
                                           selector:@selector(pasteboardChanged:)
                                               name:UIPasteboardChangedNotification
                                             object:pasteboard];
  } else if (observer != nil) {
    [NSNotificationCenter.defaultCenter removeObserver:observer];
    objc_setAssociatedObject(pasteboard, kNacrePasteboardObserverKey, nil,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  return true;
}

}  // namespace nacre_bridge

// ---- Registration ----
@interface NacrePasteboardDomain : NSObject
@end
@implementation NacrePasteboardDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "pasteboard";
  d.classes = {UIPasteboard.class, DDMatch.class};
  d.read = nacre_bridge::ReadPasteboardProperty;
  d.write = nacre_bridge::WritePasteboardProperty;
  d.readObject = nacre_bridge::ReadPasteboardObjectProperty;
  d.writeObject = nacre_bridge::WritePasteboardObjectProperty;
  d.readObjectArray = nacre_bridge::ReadPasteboardObjectArray;
  d.writeObjectArray = nacre_bridge::WritePasteboardObjectArray;
  d.call = nacre_bridge::PasteboardCall;
  d.callObject = nacre_bridge::PasteboardCallObject;
  d.callObjectArray = nacre_bridge::PasteboardCallObjectArray;
  d.callAsync = nacre_bridge::PasteboardCallAsync;
  d.classCall = nacre_bridge::PasteboardClassCall;
  d.classCallObject = nacre_bridge::PasteboardClassCallObject;
  d.classObject = nacre_bridge::PasteboardClassObject;
  d.subscribe = nacre_bridge::PasteboardSetSubscription;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
