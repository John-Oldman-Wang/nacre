// Logging, JSON encoding and decoding, struct <-> JSON, environment snapshot.
// Every other file on the bridge uses this one; it depends on no other bridge file.

#import "NacreBridge.h"

#include "TextCodec.h"   // core/engine/

#include <cmath>
#include <cstring>
#include <vector>

#import <os/log.h>

@implementation NacreBlob
@end

namespace nacre_bridge {

os_log_t JSLog() {
  static os_log_t log = os_log_create("nacre", "js");
  return log;
}

os_log_t RuntimeLog() {
  static os_log_t log = os_log_create("nacre", "runtime");
  return log;
}

const char* LevelName(nacre::LogLevel level) {
  switch (level) {
    case nacre::LogLevel::Debug: return "debug";
    case nacre::LogLevel::Log: return "log";
    case nacre::LogLevel::Info: return "info";
    case nacre::LogLevel::Warn: return "warn";
    case nacre::LogLevel::Error: return "error";
  }
  return "log";
}

// console.* writes to both stdout (visible in a terminal / simctl --console-pty) and the system log
// (visible in the Xcode console)
void WriteJSLog(nacre::LogLevel level, const std::string& message) {
  fprintf(stdout, "[JS][%s] %s\n", LevelName(level), message.c_str());
  fflush(stdout);
  os_log_type_t type = OS_LOG_TYPE_DEFAULT;
  if (level == nacre::LogLevel::Error) type = OS_LOG_TYPE_ERROR;
  if (level == nacre::LogLevel::Debug) type = OS_LOG_TYPE_DEBUG;
  os_log_with_type(JSLog(), type, "[%{public}s] %{public}s", LevelName(level), message.c_str());
}

void WriteRuntimeLog(NSString* message) {
  fprintf(stdout, "[nacre] %s\n", message.UTF8String);
  fflush(stdout);
  os_log(RuntimeLog(), "%{public}@", message);
}

double NowMs() { return [NSDate date].timeIntervalSince1970 * 1000.0; }

NSString* BackgroundRefreshName(UIBackgroundRefreshStatus status) {
  switch (status) {
    case UIBackgroundRefreshStatusRestricted: return @"restricted";
    case UIBackgroundRefreshStatusDenied: return @"denied";
    case UIBackgroundRefreshStatusAvailable: return @"available";
  }
  return @"unknown";
}

NSString* SceneActivationName(UISceneActivationState state) {
  switch (state) {
    case UISceneActivationStateUnattached: return @"unattached";
    case UISceneActivationStateForegroundActive: return @"foregroundActive";
    case UISceneActivationStateForegroundInactive: return @"foregroundInactive";
    case UISceneActivationStateBackground: return @"background";
  }
  return @"unknown";
}

const char* StateName(int state) {
  switch (state) {
    case UIApplicationStateActive: return "active";
    case UIApplicationStateInactive: return "inactive";
    case UIApplicationStateBackground: return "background";
  }
  return "unknown";
}

// Info.plist is mostly strings/numbers/booleans/arrays/dictionaries, but not everything is
// guaranteed to be JSON-serializable (NSDate and NSData are not). Walk it recursively and turn
// anything unknown into a string, so the whole serialization does not fail.
id SanitizeForJSON(id value) {
  // NSNull is already a valid JSON null and must pass through unchanged.
  // Missing it would fall to the last line, [value description], turning null into the string
  // "<null>".
  if ([value isKindOfClass:NSString.class] || [value isKindOfClass:NSNumber.class] ||
      value == NSNull.null) {
    return value;
  }
  if ([value isKindOfClass:NSArray.class]) {
    NSMutableArray* out = [NSMutableArray arrayWithCapacity:[value count]];
    for (id item in (NSArray*)value) [out addObject:SanitizeForJSON(item)];
    return out;
  }
  if ([value isKindOfClass:NSDictionary.class]) {
    NSMutableDictionary* out = [NSMutableDictionary dictionaryWithCapacity:[value count]];
    for (id key in (NSDictionary*)value) {
      out[[key description]] = SanitizeForJSON(((NSDictionary*)value)[key]);
    }
    return out;
  }
  return [value description];
}

// Main thread only: every item below is a UIKit property.
// backgroundTimeRemaining is not included: it changes continuously, so a snapshot is meaningless,
// and "the main thread never waits synchronously for JS" rules out reading it live. Revisit once
// there is another mechanism.
void RebuildEnvironment(const std::shared_ptr<AppSnapshot>& snapshot) {
  UIApplication* app = UIApplication.sharedApplication;
  NSMutableDictionary* env = [@{
    @"state" : @(StateName((int)app.applicationState)),
    @"supportsMultipleScenes" : @(app.supportsMultipleScenes),
    @"protectedDataAvailable" : @(app.isProtectedDataAvailable),
    @"layoutDirection" : app.userInterfaceLayoutDirection ==
                                 UIUserInterfaceLayoutDirectionRightToLeft
                             ? @"rtl"
                             : @"ltr",
    @"contentSizeCategory" : app.preferredContentSizeCategory ?: @"",
    @"backgroundRefreshStatus" : BackgroundRefreshName(app.backgroundRefreshStatus),
    @"idleTimerDisabled" : @(app.isIdleTimerDisabled),
  } mutableCopy];
  // This property only exists from iOS 27. **Both checks are needed**; they cover different things:
  //   #if        whether the SDK used to compile knows the symbol. Xcode 26's SDK does not
  //              declare it at all, so @available alone fails to compile (use of undeclared
  //              identifier)
  //   @available whether the device it runs on has it
  // The key is **always included**, so the API's shape does not change with the toolchain: in a
  // build from an older SDK it is always false.
  BOOL reduced = NO;
#if defined(__IPHONE_OS_VERSION_MAX_ALLOWED) && __IPHONE_OS_VERSION_MAX_ALLOWED >= 270000
  if (@available(iOS 27.0, *)) reduced = app.systemPrefersReducedResourceUsage;
#endif
  env[@"prefersReducedResourceUsage"] = @(reduced);

  NSData* data = [NSJSONSerialization dataWithJSONObject:env options:0 error:nil];
  std::string json = data ? std::string(static_cast<const char*>(data.bytes), data.length)
                          : std::string("{}");
  std::lock_guard<std::mutex> lock(snapshot->mutex);
  snapshot->environmentJSON = std::move(json);
}

// Values travel between native and JS as JSON. FragmentsAllowed lets the top level be a
// string/number/boolean, so scalars need no wrapping array.
// This one is used when the system JSON encoder cannot write the value. The only cause measured is
// a lone surrogate in a string (the remaining half of an emoji cut in the middle). Here it is
// written as an escape like \uD83D, which JS's JSON.parse accepts and reads back as the same code
// unit.
// The input is a tree after SanitizeForJSON: only NSNull, NSNumber, NSString, arrays and
// dictionaries
static void AppendJSONString(NSString* text, std::string* out) {
  out->push_back('"');
  const NSUInteger length = text.length;
  for (NSUInteger i = 0; i < length; i++) {
    const unichar c = [text characterAtIndex:i];
    if (c == '"' || c == '\\') {
      out->push_back('\\');
      out->push_back(static_cast<char>(c));
    } else if (c < 0x20) {
      char escaped[8];
      snprintf(escaped, sizeof(escaped), "\\u%04x", c);
      out->append(escaped);
    } else if (c < 0x80) {
      out->push_back(static_cast<char>(c));
    } else if (c < 0x800) {
      out->push_back(static_cast<char>(0xC0 | (c >> 6)));
      out->push_back(static_cast<char>(0x80 | (c & 0x3F)));
    } else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < length &&
               [text characterAtIndex:i + 1] >= 0xDC00 && [text characterAtIndex:i + 1] <= 0xDFFF) {
      // A surrogate pair: combine into one code point and write it as four bytes
      const unichar low = [text characterAtIndex:++i];
      const uint32_t point = 0x10000 + ((static_cast<uint32_t>(c) - 0xD800) << 10) + (low - 0xDC00);
      out->push_back(static_cast<char>(0xF0 | (point >> 18)));
      out->push_back(static_cast<char>(0x80 | ((point >> 12) & 0x3F)));
      out->push_back(static_cast<char>(0x80 | ((point >> 6) & 0x3F)));
      out->push_back(static_cast<char>(0x80 | (point & 0x3F)));
    } else if (c >= 0xD800 && c <= 0xDFFF) {
      // A lone one: escape it
      char escaped[8];
      snprintf(escaped, sizeof(escaped), "\\u%04x", c);
      out->append(escaped);
    } else {
      out->push_back(static_cast<char>(0xE0 | (c >> 12)));
      out->push_back(static_cast<char>(0x80 | ((c >> 6) & 0x3F)));
      out->push_back(static_cast<char>(0x80 | (c & 0x3F)));
    }
  }
  out->push_back('"');
}

// node is a value native itself sends back (already through SanitizeForJSON), not one JS gave
static void AppendJSONValue(id node, std::string* out, int depth) {
  if (depth > 80 || node == nil || node == NSNull.null) {
    out->append("null");
  } else if ([node isKindOfClass:NSString.class]) {
    AppendJSONString(node, out);
  } else if ([node isKindOfClass:NSNumber.class]) {
    if (CFGetTypeID((__bridge CFTypeRef)node) == CFBooleanGetTypeID()) {
      out->append([node boolValue] ? "true" : "false");
    } else {
      const double number = [node doubleValue];
      if (!std::isfinite(number)) {
        out->append("null");
      } else if (number == std::trunc(number) && std::fabs(number) < 1e15) {
        out->append(std::to_string([node longLongValue]));
      } else {
        char text[32];
        snprintf(text, sizeof(text), "%.17g", number);
        out->append(text);
      }
    }
  } else if ([node isKindOfClass:NSArray.class]) {
    out->push_back('[');
    bool first = true;
    for (id item in (NSArray*)node) {
      if (!first) out->push_back(',');
      first = false;
      AppendJSONValue(item, out, depth + 1);
    }
    out->push_back(']');
  } else if ([node isKindOfClass:NSDictionary.class]) {
    out->push_back('{');
    bool first = true;
    for (id key in (NSDictionary*)node) {
      if (![key isKindOfClass:NSString.class]) continue;
      if (!first) out->push_back(',');
      first = false;
      AppendJSONString(key, out);
      out->push_back(':');
      AppendJSONValue(((NSDictionary*)node)[key], out, depth + 1);
    }
    out->push_back('}');
  } else {
    out->append("null");
  }
}

NSString* NacreDecodeUtf8(NSData* data) {
  nacre::Utf8StreamState state;
  nacre::Utf8DecodeOptions options;   // not fatal, strip leading BOM, this chunk is all the input
  std::u16string out;
  nacre::DecodeUtf8(static_cast<const uint8_t*>(data.bytes), data.length, options, &state, &out);
  return [[NSString alloc] initWithCharacters:reinterpret_cast<const unichar*>(out.data())
                                       length:out.size()];
}

std::string EncodeJSON(id value) {
  id safe = SanitizeForJSON(value ?: NSNull.null);
  NSData* data = nil;
  @try {
    data = [NSJSONSerialization dataWithJSONObject:safe
                                           options:NSJSONWritingFragmentsAllowed
                                             error:nil];
  } @catch (NSException* e) {
    data = nil;
  }
  if (data != nil) return std::string(static_cast<const char*>(data.bytes), data.length);
  // The system encoder cannot write it. Write it ourselves instead of giving "null", which would
  // make a string with a lone surrogate read back as null
  std::string out;
  AppendJSONValue(safe, &out, 0);
  return out;
}

// ---- Arguments packed by the engine (format: see PackInto in Engine.cpp) ----
namespace {

struct PackedReader {
  const char* at;
  const char* end;
  bool ok = true;

  bool Take(void* into, size_t size) {
    if (!ok || static_cast<size_t>(end - at) < size) { ok = false; return false; }
    memcpy(into, at, size);
    at += size;
    return true;
  }
  NSString* Units() {
    uint32_t length = 0;
    if (!Take(&length, sizeof(length))) return nil;
    const size_t bytes = static_cast<size_t>(length) * 2;
    if (static_cast<size_t>(end - at) < bytes) { ok = false; return nil; }
    // Build from code units: a leading U+FEFF and lone surrogates are kept as they are. The buffer
    // is not guaranteed to be aligned, so copy to an aligned place first
    std::vector<unichar> units(length);
    if (length > 0) memcpy(units.data(), at, bytes);
    at += bytes;
    return [NSString stringWithCharacters:units.data() length:length];
  }
  id Value(int depth) {
    char tag = 0;
    if (depth > 80 || !Take(&tag, 1)) { ok = false; return nil; }
    switch (tag) {
      case 'z': return NSNull.null;
      case 't': return @YES;
      case 'f': return @NO;
      case 'd': {
        double number = 0;
        if (!Take(&number, sizeof(number))) return nil;
        // Integers become integer-typed NSNumbers, the same as the system JSON parser used to give:
        // some places splice them into error text, and 17 should not become 17.0
        if (number == std::trunc(number) && std::fabs(number) <= 9007199254740992.0) {
          return @(static_cast<long long>(number));
        }
        return @(number);
      }
      case 's': return Units();
      case 'a': {
        uint32_t count = 0;
        if (!Take(&count, sizeof(count))) return nil;
        NSMutableArray* array = [NSMutableArray arrayWithCapacity:MIN(count, 1024u)];
        for (uint32_t i = 0; i < count && ok; i++) {
          id item = Value(depth + 1);
          if (item != nil) [array addObject:item];
        }
        return array;
      }
      case 'o': {
        uint32_t count = 0;
        if (!Take(&count, sizeof(count))) return nil;
        NSMutableDictionary* dict = [NSMutableDictionary dictionaryWithCapacity:MIN(count, 1024u)];
        for (uint32_t i = 0; i < count && ok; i++) {
          NSString* key = Units();
          id item = Value(depth + 1);
          if (key != nil && item != nil) dict[key] = item;
        }
        return dict;
      }
      default:
        ok = false;
        return nil;
    }
  }
};

}  // namespace

// Decode a value JS gave into native objects. The name is historical; it now accepts two forms:
//   - Bytes packed by the engine (starting with 0x01): arguments to property writes, method calls,
//     constructors, class methods and async methods are all this form. Strings come through
//     unchanged, with no encoding conversion
//   - JSON text: the few places where a built-in script JSON.stringify's something itself and
//     passes it as a string (for example fetch's options) still use this form
id DecodeJSON(const std::string& json) {
  if (!json.empty() && json[0] == '\x01') {
    PackedReader reader{json.data() + 1, json.data() + json.size()};
    id value = reader.Value(0);
    if (!reader.ok || reader.at != reader.end) return nil;   // malformed: treat as absent
    return value == NSNull.null ? nil : value;
  }
  NSData* data = [NSData dataWithBytes:json.data() length:json.size()];
  id value = [NSJSONSerialization JSONObjectWithData:data
                                             options:NSJSONReadingFragmentsAllowed
                                               error:nil];
  return (value == nil || value == NSNull.null) ? nil : value;
}

// ---- Taking arguments: check only, do not convert ----
// Error messages say what was received. These are the only kinds visible after crossing the bridge
// as JSON
static NSString* DescribeForError(id given) {
  if (given == nil || given == NSNull.null) return @"null";
  if ([given isKindOfClass:NSString.class]) return [NSString stringWithFormat:@"\"%@\"", given];
  if ([given isKindOfClass:NSNumber.class]) {
    if (CFGetTypeID((__bridge CFTypeRef)given) == CFBooleanGetTypeID()) {
      return [given boolValue] ? @"true" : @"false";
    }
    return [given description];
  }
  if ([given isKindOfClass:NSArray.class]) return @"an array";
  if ([given isKindOfClass:NSDictionary.class]) return @"an object";
  return NSStringFromClass([given class]);
}

static bool IsBoolean(id given) {
  return [given isKindOfClass:NSNumber.class] &&
         CFGetTypeID((__bridge CFTypeRef)given) == CFBooleanGetTypeID();
}

bool RequireNumber(id given, NSString* what, std::string* error) {
  if ([given isKindOfClass:NSNumber.class] && !IsBoolean(given) &&
      isfinite([given doubleValue])) {
    return true;
  }
  *error = [NSString stringWithFormat:@"%@ must be a finite number, got %@", what,
                                      DescribeForError(given)].UTF8String;
  return false;
}

bool RequireInteger(id given, NSString* what, std::string* error) {
  if (!RequireNumber(given, what, error)) return false;
  double d = [given doubleValue];
  if (d == floor(d)) return true;
  *error = [NSString stringWithFormat:@"%@ must be an integer, got %@", what,
                                      DescribeForError(given)].UTF8String;
  return false;
}

bool RequireBool(id given, NSString* what, std::string* error) {
  if (IsBoolean(given)) return true;
  *error = [NSString stringWithFormat:@"%@ must be true or false, got %@", what,
                                      DescribeForError(given)].UTF8String;
  return false;
}

void ObjectTypeError(const std::string& what, const char* className, bool nullable,
                     std::string* error) {
  if (error == nullptr || !error->empty()) return;
  *error = what + " needs a " + className + (nullable ? " or null" : "");
}

double SafeNumber(id given) {
  if ([given isKindOfClass:NSNumber.class]) {
    double d = [given doubleValue];
    return isfinite(d) ? d : 0;
  }
  return 0;
}

// Struct <-> JSON. The wire format is flat (CGRect is x/y/width/height, not nested origin/size);
// the JS CGRect class provides the nested view. The wire format is an internal convention, so
// changing the encoding later does not affect JS.
NSDictionary* PointToJSON(CGPoint p) { return @{@"x": @(p.x), @"y": @(p.y)}; }
NSDictionary* SizeToJSON(CGSize z) { return @{@"width": @(z.width), @"height": @(z.height)}; }
// Frame rate range. Three floats; the last says "preferred", and 0 means follow the hardware
NSDictionary* FrameRateRangeToJSON(CAFrameRateRange r) {
  return @{@"minimum": @(r.minimum), @"maximum": @(r.maximum),
           @"preferred": @(r.preferred)};
}
NSDictionary* InsetsToJSON(UIEdgeInsets i) {
  return @{@"top": @(i.top), @"left": @(i.left),
           @"bottom": @(i.bottom), @"right": @(i.right)};
}
// Directional edge insets. The same as UIEdgeInsets, except left and right become "the side where
// text starts / ends"; in right-to-left languages the two swap
NSDictionary* DirectionalInsetsToJSON(NSDirectionalEdgeInsets i) {
  return @{@"top": @(i.top), @"leading": @(i.leading),
           @"bottom": @(i.bottom), @"trailing": @(i.trailing)};
}
NSDictionary* RectToJSON(CGRect r) {
  return @{@"x": @(r.origin.x), @"y": @(r.origin.y),
           @"width": @(r.size.width), @"height": @(r.size.height)};
}
CGPoint JSONToPoint(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  return CGPointMake(SafeNumber(d[@"x"]), SafeNumber(d[@"y"]));
}
CGSize JSONToSize(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  return CGSizeMake(SafeNumber(d[@"width"]), SafeNumber(d[@"height"]));
}
CAFrameRateRange JSONToFrameRateRange(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  return CAFrameRateRangeMake(SafeNumber(d[@"minimum"]), SafeNumber(d[@"maximum"]),
                              SafeNumber(d[@"preferred"]));
}
CGRect JSONToRect(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  return CGRectMake(SafeNumber(d[@"x"]), SafeNumber(d[@"y"]),
                    SafeNumber(d[@"width"]), SafeNumber(d[@"height"]));
}
NSDictionary* TransformToJSON(CGAffineTransform t) {
  return @{@"a": @(t.a), @"b": @(t.b), @"c": @(t.c),
           @"d": @(t.d), @"tx": @(t.tx), @"ty": @(t.ty)};
}
CGAffineTransform JSONToTransform(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  return CGAffineTransformMake(SafeNumber(d[@"a"]), SafeNumber(d[@"b"]),
                               SafeNumber(d[@"c"]), SafeNumber(d[@"d"]),
                               SafeNumber(d[@"tx"]), SafeNumber(d[@"ty"]));
}
NSDictionary* Transform3DToJSON(CATransform3D t) {
  return @{@"m11": @(t.m11), @"m12": @(t.m12), @"m13": @(t.m13), @"m14": @(t.m14),
           @"m21": @(t.m21), @"m22": @(t.m22), @"m23": @(t.m23), @"m24": @(t.m24),
           @"m31": @(t.m31), @"m32": @(t.m32), @"m33": @(t.m33), @"m34": @(t.m34),
           @"m41": @(t.m41), @"m42": @(t.m42), @"m43": @(t.m43), @"m44": @(t.m44)};
}
CATransform3D JSONToTransform3D(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  CATransform3D t;
  t.m11 = SafeNumber(d[@"m11"]); t.m12 = SafeNumber(d[@"m12"]);
  t.m13 = SafeNumber(d[@"m13"]); t.m14 = SafeNumber(d[@"m14"]);
  t.m21 = SafeNumber(d[@"m21"]); t.m22 = SafeNumber(d[@"m22"]);
  t.m23 = SafeNumber(d[@"m23"]); t.m24 = SafeNumber(d[@"m24"]);
  t.m31 = SafeNumber(d[@"m31"]); t.m32 = SafeNumber(d[@"m32"]);
  t.m33 = SafeNumber(d[@"m33"]); t.m34 = SafeNumber(d[@"m34"]);
  t.m41 = SafeNumber(d[@"m41"]); t.m42 = SafeNumber(d[@"m42"]);
  t.m43 = SafeNumber(d[@"m43"]); t.m44 = SafeNumber(d[@"m44"]);
  return t;
}
NSDirectionalEdgeInsets JSONToDirectionalInsets(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  return NSDirectionalEdgeInsetsMake(SafeNumber(d[@"top"]), SafeNumber(d[@"leading"]),
                                     SafeNumber(d[@"bottom"]), SafeNumber(d[@"trailing"]));
}
UIEdgeInsets JSONToInsets(id v) {
  NSDictionary* d = [v isKindOfClass:NSDictionary.class] ? v : @{};
  return UIEdgeInsetsMake(SafeNumber(d[@"top"]), SafeNumber(d[@"left"]),
                          SafeNumber(d[@"bottom"]), SafeNumber(d[@"right"]));
}

// Enums: always strings on the JS side. The names are ours (type prefix removed, first letter
// lowercased); the numeric values come from the SDK. NSTextAlignment's values change with the ABI
// (Center is 1 on iOS, 2 on macOS), so this table can only live in the native layer; hard-coding
// indexes in JS would be wrong.
//
// Returns NO when the name is not found, and the caller makes JS throw.
//
// The list of valid values in the error message must be the same table actually used for lookup,
// otherwise the two drift apart over time. So NamesForXxx derives from that same table, and the JS
// side keeps no copy.
//
// Names are sorted by enum value so the order is stable: NSDictionary's iteration order is not
// guaranteed.

std::string InfoDictionaryJSON() {
  NSDictionary* info = NSBundle.mainBundle.infoDictionary ?: @{};
  id safe = SanitizeForJSON(info);
  NSError* error = nil;
  NSData* data = [NSJSONSerialization dataWithJSONObject:safe options:0 error:&error];
  if (!data) {
    WriteRuntimeLog([NSString stringWithFormat:@"failed to serialize Info.plist: %@", error.localizedDescription]);
    return "{}";
  }
  return std::string(static_cast<const char*>(data.bytes), data.length);
}

}  // namespace nacre_bridge
