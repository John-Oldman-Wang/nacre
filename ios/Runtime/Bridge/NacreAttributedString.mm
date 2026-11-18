// Rich text: NSAttributedString / NSMutableAttributedString, the paragraph styles NSParagraphStyle /
// NSMutableParagraphStyle, the shadow NSShadow, the attachment NSTextAttachment, and the places
// that show rich text: attributedText on UILabel, UITextField and UITextView (and text fields'
// attributedPlaceholder), and UIButton's per-state rich text titles.
//
// One domain per file, holding its branches on every channel; each entry point returns "claimed or
// not". This domain is **registered** (+load at the end of the file), and the core doesn't know it,
// so all functions are static.
// The four view classes belong to other domains; they are listed in classes here, and only the
// names this domain adds are claimed. For every other name it says "not claimed", and the
// dispatcher goes on to ask the original domain.
//
// ---- How attribute dictionaries cross the bridge ----
//
// A set of attributes is a dictionary "mixing objects and scalars": a font is an object, a color is
// a string on the JS side already turned into a UIColor object when crossing the bridge, kerning is
// a number, underline is an array of names. The bridge has no "dictionary" parameter, but the
// argument pack of the method channel is already **two arrays aligned by index**: scalars in
// values, objects in ptrs (see NacreArgs). So the dictionary is flattened into "key, value, key,
// value…" after the fixed arguments:
//
//     addAttributes:range:   [ range, "font", <UIFont>, "kern", 2, … ]
//
// Keys are always strings in scalar slots; a value goes in the object slot if it is an object,
// otherwise in the scalar slot.
// No new channel is needed. In the read direction one call can't bring everything back (a return
// value is either JSON or an array of objects), so it is split into two calls: first the JSON
// (scalar values + which keys are objects), then those objects, both ordered by AttributeKeyPairs,
// and the JS side matches them up by index. JS doesn't yield the main thread between the two calls,
// so the content can't change.
//
// ---- Value semantics ----
//
// Paragraph styles and shadows are mutable objects. Putting them into rich text stores a **copy**,
// and reading gives a copy too: the value in the rich text doesn't change when the outside object
// is changed later, and changing an object read out doesn't affect the rich text. Fonts and colors
// are immutable anyway and are stored as is. Attachments are stored as is: their identity matters
// (the same attachment object reads back as itself).
//
// Rich text read back from views (label.attributedText and the like) is always an immutable
// snapshot: UITextView sits on a mutable text storage, and handing that out would let JS change the
// content behind the view's back.

#import "NacreBridge.h"

namespace nacre_bridge {

// ---- Attribute keys ----
// JS-side names <-> NS…AttributeName. **The order matters**: when reading attributes, both calls
// are ordered this way so the objects line up by index
// nacre:enum-type AttributeKey = NSAttributedStringKey
NACRE_STRING_ENUM_MAP(AttributeKey,
                      @[ @"font", NSFontAttributeName ],
                      @[ @"paragraphStyle", NSParagraphStyleAttributeName ],
                      @[ @"foregroundColor", NSForegroundColorAttributeName ],
                      @[ @"backgroundColor", NSBackgroundColorAttributeName ],
                      @[ @"ligature", NSLigatureAttributeName ],
                      @[ @"kern", NSKernAttributeName ],
                      @[ @"tracking", NSTrackingAttributeName ],
                      @[ @"strikethroughStyle", NSStrikethroughStyleAttributeName ],
                      @[ @"underlineStyle", NSUnderlineStyleAttributeName ],
                      @[ @"strokeColor", NSStrokeColorAttributeName ],
                      @[ @"strokeWidth", NSStrokeWidthAttributeName ],
                      @[ @"shadow", NSShadowAttributeName ],
                      @[ @"attachment", NSAttachmentAttributeName ],
                      @[ @"link", NSLinkAttributeName ],
                      @[ @"baselineOffset", NSBaselineOffsetAttributeName ],
                      @[ @"underlineColor", NSUnderlineColorAttributeName ],
                      @[ @"strikethroughColor", NSStrikethroughColorAttributeName ])

// Underline and strikethrough. In the header it is NS_OPTIONS, but **not one bit per name**: double
// is 0x09 (overlapping single's 0x01), and the four dash patterns are a three-bit number from 0x0100
// to 0x0400 (dashDot is 0x0300, equal to dot | dash). So name -> value can use the bitmask macro
// (OR them together), but value -> name can't (9 would be split into single and double); that half
// is decoded in UnderlineNames below in three parts: "line style / pattern / byWord"
NACRE_MASK_MAP(UnderlineStyle, NSUnderlineStyle,
               @"single": @(NSUnderlineStyleSingle),
               @"thick": @(NSUnderlineStyleThick),
               @"double": @(NSUnderlineStyleDouble),
               @"patternDot": @(NSUnderlineStylePatternDot),
               @"patternDash": @(NSUnderlineStylePatternDash),
               @"patternDashDot": @(NSUnderlineStylePatternDashDot),
               @"patternDashDotDot": @(NSUnderlineStylePatternDashDotDot),
               @"byWord": @(NSUnderlineStyleByWord))

NACRE_MASK_MAP(StringDrawingOptions, NSStringDrawingOptions,
               @"usesLineFragmentOrigin": @(NSStringDrawingUsesLineFragmentOrigin),
               @"usesFontLeading": @(NSStringDrawingUsesFontLeading),
               @"usesDeviceMetrics": @(NSStringDrawingUsesDeviceMetrics),
               @"truncatesLastVisibleLine": @(NSStringDrawingTruncatesLastVisibleLine))

NACRE_ENUM_MAP(WritingDirection, NSWritingDirection,
               @"natural": @(NSWritingDirectionNatural),
               @"leftToRight": @(NSWritingDirectionLeftToRight),
               @"rightToLeft": @(NSWritingDirectionRightToLeft))

static const NSInteger kUnderlineLineMask = 0x0F;
static const NSInteger kUnderlinePatternMask = 0x0700;

// value -> names, in a fixed order: line style, pattern, byWord
static NSArray<NSString*>* UnderlineNames(NSInteger value) {
  NSMutableArray<NSString*>* out = [NSMutableArray array];
  switch (value & kUnderlineLineMask) {
    case NSUnderlineStyleSingle: [out addObject:@"single"]; break;
    case NSUnderlineStyleThick: [out addObject:@"thick"]; break;
    case NSUnderlineStyleDouble: [out addObject:@"double"]; break;
    default: break;   // 0, or a combination the system wrote itself that has no name in the header
  }
  switch (value & kUnderlinePatternMask) {
    case NSUnderlineStylePatternDot: [out addObject:@"patternDot"]; break;
    case NSUnderlineStylePatternDash: [out addObject:@"patternDash"]; break;
    case NSUnderlineStylePatternDashDot: [out addObject:@"patternDashDot"]; break;
    case NSUnderlineStylePatternDashDotDot: [out addObject:@"patternDashDotDot"]; break;
    default: break;
  }
  if (value & NSUnderlineStyleByWord) [out addObject:@"byWord"];
  return out;
}

// Array of names -> value. At most one line style and one pattern: ORing two line styles
// (single | thick = 3) gives a value the header doesn't have, which isn't left to the system to
// guess.
// Returns false on error, with error already filled
static bool UnderlineFromNames(NSString* what, id value, NSInteger* out, std::string* error) {
  NSUnderlineStyle mask = NSUnderlineStyleNone;
  id bad = nil;
  if (!UnderlineStyleFromNames(value, &mask, &bad)) {
    *error = bad != nil
                 ? EnumError(what, bad, NamesForUnderlineStyle())
                 : [NSString stringWithFormat:
                       @"%@ must be an array of style names; expected any of: %@", what,
                       NamesForUnderlineStyle()].UTF8String;
    return false;
  }
  NSUInteger lines = 0;
  NSUInteger patterns = 0;
  for (NSString* name in (NSArray*)value) {
    if ([name isEqualToString:@"single"] || [name isEqualToString:@"thick"] ||
        [name isEqualToString:@"double"]) {
      lines++;
    } else if ([name hasPrefix:@"pattern"]) {
      patterns++;
    }
  }
  if (lines > 1) {
    *error = [NSString stringWithFormat:@"%@ takes at most one of single / thick / double", what]
                 .UTF8String;
    return false;
  }
  if (patterns > 1) {
    *error = [NSString stringWithFormat:
                 @"%@ takes at most one of patternDot / patternDash / patternDashDot / "
                 @"patternDashDotDot", what].UTF8String;
    return false;
  }
  *out = (NSInteger)mask;
  return true;
}

// ---- Arguments ----
// The functions below return true when **the value is usable**, so the NACRE_NUM macros can't be
// used inside them (on failure those macros make the enclosing function return "true", which here
// means exactly the opposite)

// Non-negative integers: indices, range locations and lengths. The upper bound is 2^53 - 1 (the
// largest integer JS represents exactly): natively it is a 64-bit unsigned number, and JS can give
// numbers like 1e300, whose direct conversion is undefined behavior
static bool AttrCount(NSString* what, id value, NSUInteger* out, std::string* error) {
  if (!RequireInteger(value, what, error)) return false;
  double d = SafeNumber(value);
  if (d < 0) {
    *error = [NSString stringWithFormat:@"%@ must be a non-negative integer", what].UTF8String;
    return false;
  }
  static const double kLargest = 9007199254740991.0;
  *out = (NSUInteger)(d > kLargest ? kLargest : d);
  return true;
}

// An index. With allowEnd YES it may equal the length (an insertion point); otherwise it must point
// at a code unit. Out of bounds, Foundation throws NSRangeException; check first and include the
// length in the error
static bool AttrIndex(NSString* what, id value, NSUInteger length, BOOL allowEnd,
                      NSUInteger* out, std::string* error) {
  if (!AttrCount(what, value, out, error)) return false;
  if (*out > length || (!allowEnd && *out == length)) {
    *error = [NSString stringWithFormat:@"%@ %lu is out of bounds; the string length is %lu",
                                        what, (unsigned long)*out, (unsigned long)length]
                 .UTF8String;
    return false;
  }
  return true;
}

// An NSRange, crossing the bridge as { location, length }, which must lie entirely within
// [0, length]
static bool AttrRange(NSString* what, id value, NSUInteger length, NSRange* out,
                      std::string* error) {
  if (![value isKindOfClass:NSDictionary.class]) {
    *error = [NSString stringWithFormat:@"%@ needs an object with location and length", what]
                 .UTF8String;
    return false;
  }
  NSDictionary* dict = (NSDictionary*)value;
  NSUInteger location = 0;
  NSUInteger count = 0;
  if (!AttrCount([what stringByAppendingString:@".location"], dict[@"location"], &location,
                 error)) {
    return false;
  }
  if (!AttrCount([what stringByAppendingString:@".length"], dict[@"length"], &count, error)) {
    return false;
  }
  // Each number is at most 2^53, so their sum can't overflow
  if (location + count > length) {
    *error = [NSString stringWithFormat:
                 @"%@ {%lu, %lu} is out of bounds; the string length is %lu", what,
                 (unsigned long)location, (unsigned long)count, (unsigned long)length]
                 .UTF8String;
    return false;
  }
  *out = NSMakeRange(location, count);
  return true;
}

static NSDictionary* AttrRangeToJSON(NSRange range) {
  return @{@"location": @(range.location), @"length": @(range.length)};
}

// Object arguments: objects aren't converted and must be the required class. With nullable NO, nil
// isn't allowed either.
// scalar is the scalar slot at the same index: when JS gives a string, a number and so on, the
// object slot is empty, and that has to be told apart from "given null": the former is always a
// wrong type
static bool AttrObject(id object, id scalar, Class cls, const char* className, bool nullable,
                       NSString* what, std::string* error) {
  BOOL scalarGiven = scalar != nil && scalar != NSNull.null;
  if (!scalarGiven && object == nil && nullable) return true;
  if (!scalarGiven && [object isKindOfClass:cls]) return true;
  ObjectTypeError(what.UTF8String, className, nullable, error);
  return false;
}

static bool NonNegative(double value, NSString* what, std::string* error) {
  if (value >= 0) return true;
  *error = [NSString stringWithFormat:@"%@ must be a non-negative number", what].UTF8String;
  return false;
}

// ---- Attribute dictionaries: JS -> native ----

// The value of one attribute. name is the JS-side name. Returns nil on error, with error already
// filled. All types were converted on the JS side; this only validates
static id AttributeValue(NSString* name, id object, id scalar, std::string* error) {
  auto typed = [&](Class cls, const char* className) -> id {
    return AttrObject(object, scalar, cls, className, false, name, error) ? object : nil;
  };
  if ([name isEqualToString:@"font"]) return typed(UIFont.class, "UIFont");
  if ([name isEqualToString:@"foregroundColor"] || [name isEqualToString:@"backgroundColor"] ||
      [name isEqualToString:@"strokeColor"] || [name isEqualToString:@"underlineColor"] ||
      [name isEqualToString:@"strikethroughColor"]) {
    return typed(UIColor.class, "UIColor");
  }
  // Mutable objects are stored as copies; see the top of the file
  if ([name isEqualToString:@"paragraphStyle"]) {
    return [typed(NSParagraphStyle.class, "NSParagraphStyle") copy];
  }
  if ([name isEqualToString:@"shadow"]) return [typed(NSShadow.class, "NSShadow") copy];
  if ([name isEqualToString:@"attachment"]) {
    return typed(NSTextAttachment.class, "NSTextAttachment");
  }
  if ([name isEqualToString:@"ligature"]) {
    return RequireInteger(scalar, name, error) ? scalar : nil;
  }
  if ([name isEqualToString:@"kern"] || [name isEqualToString:@"tracking"] ||
      [name isEqualToString:@"strokeWidth"] || [name isEqualToString:@"baselineOffset"]) {
    return RequireNumber(scalar, name, error) ? scalar : nil;
  }
  if ([name isEqualToString:@"underlineStyle"] || [name isEqualToString:@"strikethroughStyle"]) {
    NSInteger mask = 0;
    return UnderlineFromNames(name, scalar, &mask, error) ? @(mask) : nil;
  }
  if ([name isEqualToString:@"link"]) {
    if (![scalar isKindOfClass:NSString.class]) {
      *error = "link needs a string";
      return nil;
    }
    // The header: NSURL (preferred) or NSString. If it parses under strict rules, store an NSURL (whose
    // absoluteString equals the string written); otherwise store the string as is. Either way, what
    // reads back is the string that was written
    NSURL* url = [NSURL URLWithString:(NSString*)scalar encodingInvalidCharacters:NO];
    return url != nil ? (id)url : scalar;
  }
  *error = EnumError(@"attribute", name, NamesForAttributeKey());
  return nil;
}

// "key, value, key, value…" in the argument pack starting at start -> attribute dictionary.
// Returns false on error, with error already filled
static bool AttributesFromArgs(const NacreArgs& args, NSUInteger start,
                               NSDictionary<NSAttributedStringKey, id>** out,
                               std::string* error) {
  NSMutableDictionary<NSAttributedStringKey, id>* attrs = [NSMutableDictionary dictionary];
  const NSUInteger count = args.values.count;
  if (count > start && (count - start) % 2 != 0) {
    *error = "attributes must arrive as name / value pairs";
    return false;
  }
  for (NSUInteger i = start; i + 1 < count; i += 2) {
    id name = args.value(i);
    NSAttributedStringKey key = AttributeKeyFromName(name);
    if (key == nil) {
      *error = EnumError(@"attribute", name, NamesForAttributeKey());
      return false;
    }
    id value = AttributeValue((NSString*)name, args.object(i + 1), args.value(i + 1), error);
    if (value == nil) return false;
    attrs[key] = value;
  }
  *out = attrs;
  return true;
}

// ---- Attribute dictionaries: native -> JS ----

// If an attribute is an object, which JS class wraps it when read; returns nullptr for non-objects.
// When the value isn't the type this key should have (someone put something we don't recognize into
// the rich text), set *skip to YES and don't hand this key to JS
static const char* AttributeObjectClass(NSString* name, id value, BOOL* skip) {
  *skip = NO;
  auto expect = [&](Class cls, const char* className) -> const char* {
    if (![value isKindOfClass:cls]) *skip = YES;
    return className;
  };
  if ([name isEqualToString:@"font"]) return expect(UIFont.class, "UIFont");
  if ([name isEqualToString:@"foregroundColor"] || [name isEqualToString:@"backgroundColor"] ||
      [name isEqualToString:@"strokeColor"] || [name isEqualToString:@"underlineColor"] ||
      [name isEqualToString:@"strikethroughColor"]) {
    return expect(UIColor.class, "UIColor");
  }
  if ([name isEqualToString:@"paragraphStyle"]) {
    return expect(NSParagraphStyle.class, "NSParagraphStyle");
  }
  if ([name isEqualToString:@"shadow"]) return expect(NSShadow.class, "NSShadow");
  if ([name isEqualToString:@"attachment"]) {
    return expect(NSTextAttachment.class, "NSTextAttachment");
  }
  return nullptr;
}

// Splits the attributes at one location into two halves. Either out parameter may be null:
//   info     { values: { scalar key: value }, objects: [ object keys ] }
//   refs     those objects, in the same order as objects
// Unknown keys (added by the system itself, custom keys put there by other code) aren't handed to JS
static void SplitAttributes(NSDictionary<NSAttributedStringKey, id>* attrs,
                            NSMutableDictionary* info,
                            std::vector<nacre::NativeObjectRef>* refs) {
  NSMutableDictionary* values = [NSMutableDictionary dictionary];
  NSMutableArray<NSString*>* objects = [NSMutableArray array];
  for (NSArray* pair in AttributeKeyPairs()) {
    NSString* name = pair[0];
    id value = attrs[(NSAttributedStringKey)pair[1]];
    if (value == nil) continue;
    BOOL skip = NO;
    const char* className = AttributeObjectClass(name, value, &skip);
    if (skip) continue;
    if (className != nullptr) {
      [objects addObject:name];
      if (refs != nullptr) {
        // Mutable objects are given as copies. copy on an immutable paragraph style returns itself, so two
        // reads at the same location give the same object
        id given = value;
        if ([name isEqualToString:@"paragraphStyle"] || [name isEqualToString:@"shadow"]) {
          given = [value copy];
        }
        refs->push_back({NacreKeep(given), className});
      }
      continue;
    }
    if ([name isEqualToString:@"underlineStyle"] || [name isEqualToString:@"strikethroughStyle"]) {
      if ([value isKindOfClass:NSNumber.class]) {
        values[name] = UnderlineNames([(NSNumber*)value integerValue]);
      }
    } else if ([name isEqualToString:@"link"]) {
      if ([value isKindOfClass:NSURL.class]) {
        values[name] = ((NSURL*)value).absoluteString ?: @"";
      } else if ([value isKindOfClass:NSString.class]) {
        values[name] = value;
      }
    } else if ([value isKindOfClass:NSNumber.class]) {
      values[name] = value;
    }
  }
  if (info != nil) {
    info[@"values"] = values;
    info[@"objects"] = objects;
  }
}

// Rich text handed to JS is always an immutable snapshot (see the top of the file): read back from
// a view, an extracted range, copy(). copy on an immutable one returns itself. nil reaches the JS
// side as null
static nacre::NativeObjectRef SnapshotRef(NSAttributedString* text) {
  NSAttributedString* frozen = [text copy];
  return {NacreKeep(frozen), "NSAttributedString"};
}

// ---- Construction ----
static bool AttributedConstruct(const std::string& className, const NacreArgs& args,
                                nacre::NativeObjectRef* out, std::string* error) {
  if (className == "NSAttributedString" || className == "NSMutableAttributedString") {
    const bool mutableOne = className == "NSMutableAttributedString";
    Class cls = mutableOne ? NSMutableAttributedString.class : NSAttributedString.class;
    if (args.values.count == 0) {
      *out = {NacreKeep([[cls alloc] init]), className};
      return true;
    }
    id source = args.object(0);
    if (source != nil) {
      if (![source isKindOfClass:NSAttributedString.class] || args.values.count != 1) {
        *error = className + " needs a string, or another NSAttributedString";
        return true;
      }
      *out = {NacreKeep([[cls alloc] initWithAttributedString:(NSAttributedString*)source]),
              className};
      return true;
    }
    id string = args.value(0);
    if (![string isKindOfClass:NSString.class]) {
      *error = className + " needs a string, or another NSAttributedString";
      return true;
    }
    NSDictionary<NSAttributedStringKey, id>* attrs = nil;
    if (!AttributesFromArgs(args, 1, &attrs, error)) return true;
    *out = {NacreKeep([[cls alloc] initWithString:(NSString*)string attributes:attrs]),
            className};
    return true;
  }
  if (className == "NSParagraphStyle") {
    *out = {NacreKeep([[NSParagraphStyle alloc] init]), className};
    return true;
  }
  if (className == "NSMutableParagraphStyle") {
    *out = {NacreKeep([[NSMutableParagraphStyle alloc] init]), className};
    return true;
  }
  if (className == "NSShadow") {
    *out = {NacreKeep([[NSShadow alloc] init]), className};
    return true;
  }
  if (className == "NSTextAttachment") {
    *out = {NacreKeep([[NSTextAttachment alloc] init]), className};
    return true;
  }
  return false;
}

// ---- Class methods ----
static bool AttributedClassCallObject(const std::string& className, NSString* sel,
                                      const NacreArgs& args, nacre::NativeObjectRef* out,
                                      std::string* error) {
  if (className == "NSTextAttachment" && [sel isEqualToString:@"textAttachmentWithImage:"]) {
    id image = args.object(0);
    if (!AttrObject(image, args.value(0), UIImage.class, "UIImage", false,
                    @"textAttachmentWithImage", error)) {
      return true;
    }
    *out = {NacreKeep([NSTextAttachment textAttachmentWithImage:(UIImage*)image]),
            "NSTextAttachment"};
    return true;
  }
  if (className == "NSAttributedString" &&
      [sel isEqualToString:@"attributedStringWithAttachment:attributes:"]) {
    id attachment = args.object(0);
    if (!AttrObject(attachment, args.value(0), NSTextAttachment.class, "NSTextAttachment",
                    false, @"attributedStringWithAttachment", error)) {
      return true;
    }
    NSDictionary<NSAttributedStringKey, id>* attrs = nil;
    if (!AttributesFromArgs(args, 1, &attrs, error)) return true;
    *out = {NacreKeep([NSAttributedString
                attributedStringWithAttachment:(NSTextAttachment*)attachment
                                    attributes:attrs]),
            "NSAttributedString"};
    return true;
  }
  return false;
}

static nacre::NativeObjectRef AttributedClassObject(const std::string& className,
                                                    const std::string& name) {
  if (className == "NSParagraphStyle" && name == "defaultParagraphStyle") {
    return {NacreKeep(NSParagraphStyle.defaultParagraphStyle), "NSParagraphStyle"};
  }
  return {};
}

// ---- Scalar properties ----
static id ReadAttributedStringProperty(id object, NSString* key) {
  if ([object isKindOfClass:NSAttributedString.class]) {
    NSAttributedString* text = (NSAttributedString*)object;
    if ([key isEqualToString:@"string"]) return text.string ?: @"";
    if ([key isEqualToString:@"length"]) return @(text.length);
    return nil;
  }
  if ([object isKindOfClass:NSParagraphStyle.class]) {
    NSParagraphStyle* style = (NSParagraphStyle*)object;
    if ([key isEqualToString:@"alignment"]) {
      return NameForTextAlignment(style.alignment) ?: (id)NSNull.null;
    }
    if ([key isEqualToString:@"lineSpacing"]) return @(style.lineSpacing);
    if ([key isEqualToString:@"paragraphSpacing"]) return @(style.paragraphSpacing);
    if ([key isEqualToString:@"paragraphSpacingBefore"]) return @(style.paragraphSpacingBefore);
    if ([key isEqualToString:@"firstLineHeadIndent"]) return @(style.firstLineHeadIndent);
    if ([key isEqualToString:@"headIndent"]) return @(style.headIndent);
    if ([key isEqualToString:@"tailIndent"]) return @(style.tailIndent);
    if ([key isEqualToString:@"lineBreakMode"]) {
      return NameForLineBreakMode(style.lineBreakMode) ?: (id)NSNull.null;
    }
    if ([key isEqualToString:@"minimumLineHeight"]) return @(style.minimumLineHeight);
    if ([key isEqualToString:@"maximumLineHeight"]) return @(style.maximumLineHeight);
    if ([key isEqualToString:@"lineHeightMultiple"]) return @(style.lineHeightMultiple);
    if ([key isEqualToString:@"baseWritingDirection"]) {
      return NameForWritingDirection(style.baseWritingDirection) ?: (id)NSNull.null;
    }
    if ([key isEqualToString:@"hyphenationFactor"]) return @(style.hyphenationFactor);
    if ([key isEqualToString:@"defaultTabInterval"]) return @(style.defaultTabInterval);
    if ([key isEqualToString:@"allowsDefaultTighteningForTruncation"]) {
      return @(style.allowsDefaultTighteningForTruncation);
    }
    return nil;
  }
  if ([object isKindOfClass:NSShadow.class]) {
    NSShadow* shadow = (NSShadow*)object;
    if ([key isEqualToString:@"shadowOffset"]) return SizeToJSON(shadow.shadowOffset);
    if ([key isEqualToString:@"shadowBlurRadius"]) return @(shadow.shadowBlurRadius);
    return nil;
  }
  if ([object isKindOfClass:NSTextAttachment.class]) {
    if ([key isEqualToString:@"bounds"]) return RectToJSON(((NSTextAttachment*)object).bounds);
    return nil;
  }
  return nil;
}

static BOOL WriteAttributedStringProperty(id object, NSString* key, id value,
                                          std::string* error) {
  // Immutable paragraph styles aren't claimed here: on the JS side they have no setters, so they
  // never get here
  if ([object isKindOfClass:NSMutableParagraphStyle.class]) {
    NSMutableParagraphStyle* style = (NSMutableParagraphStyle*)object;
    if ([key isEqualToString:@"alignment"]) {
      NSTextAlignment out;
      if (!TextAlignmentFromName(value, &out)) {
        *error = EnumError(key, value, NamesForTextAlignment());
        return YES;
      }
      style.alignment = out;
      return YES;
    }
    if ([key isEqualToString:@"lineBreakMode"]) {
      NSLineBreakMode out;
      if (!LineBreakModeFromName(value, &out)) {
        *error = EnumError(key, value, NamesForLineBreakMode());
        return YES;
      }
      style.lineBreakMode = out;
      return YES;
    }
    if ([key isEqualToString:@"baseWritingDirection"]) {
      NSWritingDirection out;
      if (!WritingDirectionFromName(value, &out)) {
        *error = EnumError(key, value, NamesForWritingDirection());
        return YES;
      }
      style.baseWritingDirection = out;
      return YES;
    }
    // The header says none of these may be negative (except tailIndent: negative measures from the
    // right)
    if ([key isEqualToString:@"lineSpacing"]) {
      double v = NACRE_NUM(value, key);
      if (NonNegative(v, key, error)) style.lineSpacing = v;
      return YES;
    }
    if ([key isEqualToString:@"paragraphSpacing"]) {
      double v = NACRE_NUM(value, key);
      if (NonNegative(v, key, error)) style.paragraphSpacing = v;
      return YES;
    }
    if ([key isEqualToString:@"paragraphSpacingBefore"]) {
      double v = NACRE_NUM(value, key);
      if (NonNegative(v, key, error)) style.paragraphSpacingBefore = v;
      return YES;
    }
    if ([key isEqualToString:@"firstLineHeadIndent"]) {
      double v = NACRE_NUM(value, key);
      if (NonNegative(v, key, error)) style.firstLineHeadIndent = v;
      return YES;
    }
    if ([key isEqualToString:@"headIndent"]) {
      double v = NACRE_NUM(value, key);
      if (NonNegative(v, key, error)) style.headIndent = v;
      return YES;
    }
    if ([key isEqualToString:@"tailIndent"]) {
      style.tailIndent = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"minimumLineHeight"]) {
      double v = NACRE_NUM(value, key);
      if (NonNegative(v, key, error)) style.minimumLineHeight = v;
      return YES;
    }
    if ([key isEqualToString:@"maximumLineHeight"]) {
      double v = NACRE_NUM(value, key);
      if (NonNegative(v, key, error)) style.maximumLineHeight = v;
      return YES;
    }
    if ([key isEqualToString:@"lineHeightMultiple"]) {
      double v = NACRE_NUM(value, key);
      if (NonNegative(v, key, error)) style.lineHeightMultiple = v;
      return YES;
    }
    if ([key isEqualToString:@"hyphenationFactor"]) {
      double v = NACRE_NUM(value, key);
      if (v < 0 || v > 1) {
        *error = "hyphenationFactor must be between 0 and 1";
        return YES;
      }
      style.hyphenationFactor = (float)v;
      return YES;
    }
    if ([key isEqualToString:@"defaultTabInterval"]) {
      double v = NACRE_NUM(value, key);
      if (NonNegative(v, key, error)) style.defaultTabInterval = v;
      return YES;
    }
    if ([key isEqualToString:@"allowsDefaultTighteningForTruncation"]) {
      style.allowsDefaultTighteningForTruncation = NACRE_BOOL(value, key);
      return YES;
    }
    return NO;
  }
  if ([object isKindOfClass:NSShadow.class]) {
    NSShadow* shadow = (NSShadow*)object;
    if ([key isEqualToString:@"shadowOffset"]) {
      shadow.shadowOffset = JSONToSize(value);
      return YES;
    }
    if ([key isEqualToString:@"shadowBlurRadius"]) {
      double v = NACRE_NUM(value, key);
      if (NonNegative(v, key, error)) shadow.shadowBlurRadius = v;
      return YES;
    }
    return NO;
  }
  if ([object isKindOfClass:NSTextAttachment.class]) {
    if ([key isEqualToString:@"bounds"]) {
      ((NSTextAttachment*)object).bounds = JSONToRect(value);
      return YES;
    }
    return NO;
  }
  return NO;
}

// ---- Object properties ----
static nacre::NativeObjectRef ReadAttributedStringObjectProperty(id object,
                                                                 const std::string& name) {
  if ([object isKindOfClass:UILabel.class]) {
    if (name == "attributedText") return SnapshotRef(((UILabel*)object).attributedText);
    return {};
  }
  if ([object isKindOfClass:UITextField.class]) {
    UITextField* field = (UITextField*)object;
    if (name == "attributedText") return SnapshotRef(field.attributedText);
    if (name == "attributedPlaceholder") return SnapshotRef(field.attributedPlaceholder);
    return {};
  }
  if ([object isKindOfClass:UITextView.class]) {
    if (name == "attributedText") return SnapshotRef(((UITextView*)object).attributedText);
    return {};
  }
  if ([object isKindOfClass:UIButton.class]) {
    if (name == "currentAttributedTitle") {
      return SnapshotRef(((UIButton*)object).currentAttributedTitle);
    }
    return {};
  }
  if ([object isKindOfClass:NSShadow.class]) {
    if (name == "shadowColor") {
      // Its type in the header is id. Anything that isn't a UIColor (other code put in a CGColor or the
      // like) can't be handed out and is treated as absent
      id color = ((NSShadow*)object).shadowColor;
      return {NacreKeep([color isKindOfClass:UIColor.class] ? color : nil), "UIColor"};
    }
    return {};
  }
  if ([object isKindOfClass:NSTextAttachment.class]) {
    if (name == "image") return {NacreKeep(((NSTextAttachment*)object).image), "UIImage"};
    return {};
  }
  return {};
}

// Writing object values. Per Web IDL: objects aren't converted, null is allowed, and an object
// given must be the required class. This channel returns bool (claimed or not), so
// NACRE_OBJECT_OR_NIL can't be used
static bool WriteAttributedStringObjectProperty(id object, const std::string& name, id value,
                                                std::string* error) {
  auto attributed = [&]() -> bool {
    if (value == nil || [value isKindOfClass:NSAttributedString.class]) return true;
    ObjectTypeError(name, "NSAttributedString", true, error);
    return false;
  };
  if ([object isKindOfClass:UILabel.class]) {
    if (name == "attributedText") {
      if (attributed()) ((UILabel*)object).attributedText = (NSAttributedString*)value;
      return true;
    }
    return false;
  }
  if ([object isKindOfClass:UITextField.class]) {
    UITextField* field = (UITextField*)object;
    if (name == "attributedText") {
      if (attributed()) field.attributedText = (NSAttributedString*)value;
      return true;
    }
    if (name == "attributedPlaceholder") {
      if (attributed()) field.attributedPlaceholder = (NSAttributedString*)value;
      return true;
    }
    return false;
  }
  if ([object isKindOfClass:UITextView.class]) {
    if (name == "attributedText") {
      // Writing nil means clear. Replace it explicitly with an empty rich text rather than depending on
      // how the system handles nil (the header marks this property null_resettable)
      if (attributed()) {
        ((UITextView*)object).attributedText =
            (NSAttributedString*)value ?: [[NSAttributedString alloc] init];
      }
      return true;
    }
    return false;
  }
  if ([object isKindOfClass:NSShadow.class]) {
    if (name == "shadowColor") {
      if (value != nil && ![value isKindOfClass:UIColor.class]) {
        ObjectTypeError(name, "UIColor", true, error);
        return true;
      }
      ((NSShadow*)object).shadowColor = value;
      return true;
    }
    return false;
  }
  if ([object isKindOfClass:NSTextAttachment.class]) {
    if (name == "image") {
      if (value != nil && ![value isKindOfClass:UIImage.class]) {
        ObjectTypeError(name, "UIImage", true, error);
        return true;
      }
      ((NSTextAttachment*)object).image = (UIImage*)value;
      return true;
    }
    return false;
  }
  return false;
}

// ---- Methods: returning a scalar or nothing ----

// Those that immutable rich text has too
static bool AttributedReadMethod(NSAttributedString* text, NSString* sel, const NacreArgs& args,
                                 std::string* out, std::string* error) {
  const NSUInteger length = text.length;
  // The first half of reading attributes: scalar values, and which keys are objects. The second half
  // is in AttributedCallObjectArray
  if ([sel isEqualToString:@"nacre:attributesAtIndex:"]) {
    *out = "null";
    NSUInteger index = 0;
    if (!AttrIndex(@"attributesAtIndex index", args.value(0), length, NO, &index, error)) {
      return true;
    }
    NSMutableDictionary* info = [NSMutableDictionary dictionary];
    SplitAttributes([text attributesAtIndex:index effectiveRange:nullptr], info, nullptr);
    *out = EncodeJSON(info);
    return true;
  }
  // Split into "consecutive runs with the same attributes". Likewise gives only the first half
  if ([sel isEqualToString:@"nacre:runsInRange:"]) {
    *out = "null";
    NSRange range;
    if (!AttrRange(@"enumerateAttributesInRange range", args.value(0), length, &range, error)) {
      return true;
    }
    NSMutableArray* runs = [NSMutableArray array];
    [text enumerateAttributesInRange:range
                             options:0
                          usingBlock:^(NSDictionary<NSAttributedStringKey, id>* attrs,
                                       NSRange runRange, BOOL* stop) {
                            NSMutableDictionary* info = [NSMutableDictionary dictionary];
                            SplitAttributes(attrs, info, nullptr);
                            info[@"range"] = AttrRangeToJSON(runRange);
                            [runs addObject:info];
                          }];
    *out = EncodeJSON(runs);
    return true;
  }
  // nacre:ownership-exempt isEqualToAttributedString: —— only compares; doesn't hold
  if ([sel isEqualToString:@"isEqualToAttributedString:"]) {
    *out = "null";
    id other = args.object(0);
    if (!AttrObject(other, args.value(0), NSAttributedString.class, "NSAttributedString",
                    false, @"isEqualToAttributedString", error)) {
      return true;
    }
    *out = [text isEqualToAttributedString:(NSAttributedString*)other] ? "true" : "false";
    return true;
  }
  if ([sel isEqualToString:@"containsAttachmentsInRange:"]) {
    *out = "null";
    NSRange range;
    if (!AttrRange(@"containsAttachmentsInRange range", args.value(0), length, &range, error)) {
      return true;
    }
    *out = [text containsAttachmentsInRange:range] ? "true" : "false";
    return true;
  }
  if ([sel isEqualToString:@"size"]) {
    *out = EncodeJSON(SizeToJSON([text size]));
    return true;
  }
  if ([sel isEqualToString:@"boundingRectWithSize:options:context:"]) {
    *out = "null";
    NSStringDrawingOptions options = 0;
    id bad = nil;
    id given = args.value(1);
    if (!StringDrawingOptionsFromNames(given, &options, &bad)) {
      *error = bad != nil
                   ? EnumError(@"options", bad, NamesForStringDrawingOptions())
                   : [NSString stringWithFormat:
                         @"options must be an array of option names; expected any of: %@",
                         NamesForStringDrawingOptions()].UTF8String;
      return true;
    }
    CGRect rect = [text boundingRectWithSize:JSONToSize(args.value(0))
                                     options:options
                                     context:nil];
    *out = EncodeJSON(RectToJSON(rect));
    return true;
  }
  return false;
}

// Those only mutable rich text has
static bool AttributedWriteMethod(NSMutableAttributedString* text, NSString* sel,
                                  const NacreArgs& args, std::string* out, std::string* error) {
  const NSUInteger length = text.length;
  auto source = [&](NSUInteger i, NSString* what) -> NSAttributedString* {
    id given = args.object(i);
    return AttrObject(given, args.value(i), NSAttributedString.class, "NSAttributedString",
                      false, what, error)
               ? (NSAttributedString*)given
               : nil;
  };
  if ([sel isEqualToString:@"replaceCharactersInRange:withString:"]) {
    *out = "null";
    NSRange range;
    if (!AttrRange(@"replaceCharactersInRange range", args.value(0), length, &range, error)) {
      return true;
    }
    id string = args.value(1);
    if (![string isKindOfClass:NSString.class]) {
      *error = "replaceCharactersInRange: withString needs a string";
      return true;
    }
    [text replaceCharactersInRange:range withString:(NSString*)string];
    return true;
  }
  if ([sel isEqualToString:@"replaceCharactersInRange:withAttributedString:"]) {
    *out = "null";
    NSRange range;
    if (!AttrRange(@"replaceCharactersInRange range", args.value(0), length, &range, error)) {
      return true;
    }
    NSAttributedString* other = source(1, @"replaceCharactersInRange: withAttributedString");
    if (other == nil) return true;
    // Replacing into itself: copy first, so the system doesn't read and modify the same object at once
    [text replaceCharactersInRange:range withAttributedString:[other copy]];
    return true;
  }
  // Attributes follow range in the argument pack; see the top of the file
  if ([sel isEqualToString:@"setAttributes:range:"] ||
      [sel isEqualToString:@"addAttributes:range:"]) {
    *out = "null";
    const BOOL replacing = [sel isEqualToString:@"setAttributes:range:"];
    NSRange range;
    if (!AttrRange(replacing ? @"setAttributes range" : @"addAttributes range", args.value(0),
                   length, &range, error)) {
      return true;
    }
    NSDictionary<NSAttributedStringKey, id>* attrs = nil;
    if (!AttributesFromArgs(args, 1, &attrs, error)) return true;
    if (replacing) {
      [text setAttributes:attrs range:range];
    } else {
      [text addAttributes:attrs range:range];
    }
    return true;
  }
  if ([sel isEqualToString:@"removeAttribute:range:"]) {
    *out = "null";
    id name = args.value(0);
    NSAttributedStringKey key = AttributeKeyFromName(name);
    if (key == nil) {
      *error = EnumError(@"attribute", name, NamesForAttributeKey());
      return true;
    }
    NSRange range;
    if (!AttrRange(@"removeAttribute range", args.value(1), length, &range, error)) return true;
    [text removeAttribute:key range:range];
    return true;
  }
  if ([sel isEqualToString:@"appendAttributedString:"]) {
    *out = "null";
    NSAttributedString* other = source(0, @"appendAttributedString");
    if (other != nil) [text appendAttributedString:[other copy]];
    return true;
  }
  if ([sel isEqualToString:@"insertAttributedString:atIndex:"]) {
    *out = "null";
    NSAttributedString* other = source(0, @"insertAttributedString");
    if (other == nil) return true;
    NSUInteger index = 0;
    if (!AttrIndex(@"insertAttributedString atIndex", args.value(1), length, YES, &index,
                   error)) {
      return true;
    }
    [text insertAttributedString:[other copy] atIndex:index];
    return true;
  }
  if ([sel isEqualToString:@"deleteCharactersInRange:"]) {
    *out = "null";
    NSRange range;
    if (!AttrRange(@"deleteCharactersInRange range", args.value(0), length, &range, error)) {
      return true;
    }
    [text deleteCharactersInRange:range];
    return true;
  }
  if ([sel isEqualToString:@"setAttributedString:"]) {
    *out = "null";
    NSAttributedString* other = source(0, @"setAttributedString");
    if (other != nil) [text setAttributedString:[other copy]];
    return true;
  }
  return false;
}

static bool AttributedCallMethod(id object, NSString* sel, const NacreArgs& args,
                                 std::string* out, std::string* error) {
  if ([object isKindOfClass:NSAttributedString.class]) {
    if (AttributedReadMethod((NSAttributedString*)object, sel, args, out, error)) return true;
    if ([object isKindOfClass:NSMutableAttributedString.class]) {
      return AttributedWriteMethod((NSMutableAttributedString*)object, sel, args, out, error);
    }
    return false;
  }
  if ([object isKindOfClass:NSMutableParagraphStyle.class]) {
    // nacre:ownership-exempt setParagraphStyle: —— copies the values; the argument isn't kept
    if ([sel isEqualToString:@"setParagraphStyle:"]) {
      *out = "null";
      id other = args.object(0);
      if (AttrObject(other, args.value(0), NSParagraphStyle.class, "NSParagraphStyle", false,
                     @"setParagraphStyle", error)) {
        [(NSMutableParagraphStyle*)object setParagraphStyle:(NSParagraphStyle*)other];
      }
      return true;
    }
    return false;
  }
  if ([object isKindOfClass:UIButton.class]) {
    if ([sel isEqualToString:@"setAttributedTitle:forState:"]) {
      *out = "null";
      id title = args.object(0);
      if (!AttrObject(title, args.value(0), NSAttributedString.class, "NSAttributedString",
                      true, @"setAttributedTitle", error)) {
        return true;
      }
      UIControlState state = UIControlStateNormal;
      id bad = nil;
      if (!ControlStateArgFromNames(args.value(1), &state, &bad)) {
        *error = bad != nil
                     ? EnumError(@"state", bad, NamesForControlStateArg())
                     : [NSString stringWithFormat:
                           @"state needs an array of state names; expected any of: %@",
                           NamesForControlStateArg()].UTF8String;
        return true;
      }
      [(UIButton*)object setAttributedTitle:(NSAttributedString*)title forState:state];
      return true;
    }
    return false;
  }
  return false;
}

// ---- Methods: returning one object ----
static bool AttributedCallObject(id object, NSString* sel, const NacreArgs& args,
                                 nacre::NativeObjectRef* out, std::string* error) {
  if ([object isKindOfClass:NSAttributedString.class]) {
    NSAttributedString* text = (NSAttributedString*)object;
    if ([sel isEqualToString:@"attributedSubstringFromRange:"]) {
      NSRange range;
      if (!AttrRange(@"attributedSubstringFromRange range", args.value(0), text.length, &range,
                     error)) {
        return true;
      }
      // What is extracted from mutable rich text is also given as immutable
      *out = SnapshotRef([text attributedSubstringFromRange:range]);
      return true;
    }
    if ([sel isEqualToString:@"copy"]) {
      *out = SnapshotRef(text);
      return true;
    }
    if ([sel isEqualToString:@"mutableCopy"]) {
      *out = {NacreKeep([text mutableCopy]), "NSMutableAttributedString"};
      return true;
    }
    return false;
  }
  if ([object isKindOfClass:NSParagraphStyle.class]) {
    NSParagraphStyle* style = (NSParagraphStyle*)object;
    if ([sel isEqualToString:@"copy"]) {
      *out = {NacreKeep([style copy]), "NSParagraphStyle"};
      return true;
    }
    if ([sel isEqualToString:@"mutableCopy"]) {
      *out = {NacreKeep([style mutableCopy]), "NSMutableParagraphStyle"};
      return true;
    }
    return false;
  }
  if ([object isKindOfClass:UIButton.class]) {
    if ([sel isEqualToString:@"attributedTitleForState:"]) {
      UIControlState state = UIControlStateNormal;
      id bad = nil;
      if (!ControlStateArgFromNames(args.value(0), &state, &bad)) {
        *error = bad != nil
                     ? EnumError(@"state", bad, NamesForControlStateArg())
                     : [NSString stringWithFormat:
                           @"state needs an array of state names; expected any of: %@",
                           NamesForControlStateArg()].UTF8String;
        return true;
      }
      *out = SnapshotRef([(UIButton*)object attributedTitleForState:state]);
      return true;
    }
    return false;
  }
  return false;
}

// ---- Methods: returning a list of objects ----
// The second half of reading attributes: object values, in the same order as objects in the first
// half
static bool AttributedCallObjectArray(id object, NSString* sel, const NacreArgs& args,
                                      std::vector<nacre::NativeObjectRef>* out,
                                      std::string* error) {
  if (![object isKindOfClass:NSAttributedString.class]) return false;
  NSAttributedString* text = (NSAttributedString*)object;
  if ([sel isEqualToString:@"nacre:attributeObjectsAtIndex:"]) {
    NSUInteger index = 0;
    if (!AttrIndex(@"attributesAtIndex index", args.value(0), text.length, NO, &index, error)) {
      return true;
    }
    SplitAttributes([text attributesAtIndex:index effectiveRange:nullptr], nil, out);
    return true;
  }
  if ([sel isEqualToString:@"nacre:runObjectsInRange:"]) {
    NSRange range;
    if (!AttrRange(@"enumerateAttributesInRange range", args.value(0), text.length, &range,
                   error)) {
      return true;
    }
    [text enumerateAttributesInRange:range
                             options:0
                          usingBlock:^(NSDictionary<NSAttributedStringKey, id>* attrs,
                                       NSRange runRange, BOOL* stop) {
                            SplitAttributes(attrs, nil, out);
                          }];
    return true;
  }
  return false;
}

}  // namespace nacre_bridge

// ---- Registration ----
// The first four are this domain's own classes; the last four are view classes of other domains,
// listed only to claim the members added on them
@interface NacreAttributedStringDomain : NSObject
@end
@implementation NacreAttributedStringDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "attributed-string";
  d.classes = {NSAttributedString.class, NSParagraphStyle.class, NSShadow.class,
               NSTextAttachment.class, UILabel.class, UITextField.class, UITextView.class,
               UIButton.class};
  d.read = nacre_bridge::ReadAttributedStringProperty;
  d.write = nacre_bridge::WriteAttributedStringProperty;
  d.readObject = nacre_bridge::ReadAttributedStringObjectProperty;
  d.writeObject = nacre_bridge::WriteAttributedStringObjectProperty;
  d.call = nacre_bridge::AttributedCallMethod;
  d.callObject = nacre_bridge::AttributedCallObject;
  d.callObjectArray = nacre_bridge::AttributedCallObjectArray;
  d.construct = nacre_bridge::AttributedConstruct;
  d.classCallObject = nacre_bridge::AttributedClassCallObject;
  d.classObject = nacre_bridge::AttributedClassObject;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
