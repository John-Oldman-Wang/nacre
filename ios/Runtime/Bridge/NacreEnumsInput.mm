// Text fields and the keyboard
//
// String <-> number mappings.
//
// The name <-> number mapping can only live in the native layer: the numbers change with the ABI
// (NSTextAlignment's Center is 1 on iOS and 2 on macOS), so mapping by index in JS breaks on
// another platform.
// The macros are in NacreBridge.h, so each capability domain can be its own file.
#import "NacreBridge.h"

namespace nacre_bridge {


// ---- Text fields ----
NACRE_ENUM_MAP(KeyboardType, UIKeyboardType,
               @"default": @(UIKeyboardTypeDefault),
               @"asciiCapable": @(UIKeyboardTypeASCIICapable),
               @"numbersAndPunctuation": @(UIKeyboardTypeNumbersAndPunctuation),
               @"url": @(UIKeyboardTypeURL),
               @"numberPad": @(UIKeyboardTypeNumberPad),
               @"phonePad": @(UIKeyboardTypePhonePad),
               @"namePhonePad": @(UIKeyboardTypeNamePhonePad),
               @"emailAddress": @(UIKeyboardTypeEmailAddress),
               @"decimalPad": @(UIKeyboardTypeDecimalPad),
               @"twitter": @(UIKeyboardTypeTwitter),
               @"webSearch": @(UIKeyboardTypeWebSearch),
               @"asciiCapableNumberPad": @(UIKeyboardTypeASCIICapableNumberPad),
               @"alphabet": @(UIKeyboardTypeAlphabet))

NACRE_ENUM_MAP(ReturnKeyType, UIReturnKeyType,
               @"default": @(UIReturnKeyDefault),
               @"go": @(UIReturnKeyGo),
               @"google": @(UIReturnKeyGoogle),
               @"join": @(UIReturnKeyJoin),
               @"next": @(UIReturnKeyNext),
               @"route": @(UIReturnKeyRoute),
               @"search": @(UIReturnKeySearch),
               @"send": @(UIReturnKeySend),
               @"yahoo": @(UIReturnKeyYahoo),
               @"done": @(UIReturnKeyDone),
               @"emergencyCall": @(UIReturnKeyEmergencyCall),
               @"continue": @(UIReturnKeyContinue))

NACRE_ENUM_MAP(TextAutocapitalizationType, UITextAutocapitalizationType,
               @"none": @(UITextAutocapitalizationTypeNone),
               @"words": @(UITextAutocapitalizationTypeWords),
               @"sentences": @(UITextAutocapitalizationTypeSentences),
               @"allCharacters": @(UITextAutocapitalizationTypeAllCharacters))

NACRE_ENUM_MAP(TextAutocorrectionType, UITextAutocorrectionType,
               @"default": @(UITextAutocorrectionTypeDefault),
               @"no": @(UITextAutocorrectionTypeNo),
               @"yes": @(UITextAutocorrectionTypeYes))

NACRE_ENUM_MAP(TextSpellCheckingType, UITextSpellCheckingType,
               @"default": @(UITextSpellCheckingTypeDefault),
               @"no": @(UITextSpellCheckingTypeNo),
               @"yes": @(UITextSpellCheckingTypeYes))

// Keyboard appearance has an alias: in the header UIKeyboardAppearanceAlert =
// UIKeyboardAppearanceDark (marked Deprecated). Both names are accepted on write, but a read must
// have one definite answer, so NACRE_ENUM_MAP is not used (its reverse lookup uses an unordered
// dictionary, and which of two names for one value it gives is not deterministic; that is how
// writing dark on a text field read back as alert). An ordered table is used instead, primary name
// first.
// Same approach as UIStackViewAlignment, see NacreEnumsLayout.mm
static NSArray<NSArray*>* KeyboardAppearancePairs(void) {
  static NSArray<NSArray*>* pairs;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    pairs = @[
      @[ @"default", @(UIKeyboardAppearanceDefault) ],
      @[ @"dark", @(UIKeyboardAppearanceDark) ],
      @[ @"light", @(UIKeyboardAppearanceLight) ],
      // The following are aliases: can be written, never read back
      @[ @"alert", @(UIKeyboardAppearanceAlert) ],
    ];
  });
  return pairs;
}

BOOL KeyboardAppearanceFromName(NSString* name, UIKeyboardAppearance* out) {
  if (![name isKindOfClass:NSString.class]) return NO;
  for (NSArray* pair in KeyboardAppearancePairs()) {
    if ([pair[0] isEqualToString:name]) {
      *out = (UIKeyboardAppearance)[pair[1] integerValue];
      return YES;
    }
  }
  return NO;
}

NSString* NameForKeyboardAppearance(UIKeyboardAppearance value) {
  for (NSArray* pair in KeyboardAppearancePairs()) {
    if ([pair[1] integerValue] == (NSInteger)value) return pair[0];
  }
  return nil;
}

NSString* NamesForKeyboardAppearance(void) {
  NSMutableArray<NSString*>* names = [NSMutableArray array];
  for (NSArray* pair in KeyboardAppearancePairs()) [names addObject:pair[0]];
  return [names componentsJoinedByString:@" / "];
}

NACRE_ENUM_MAP(TextBorderStyle, UITextBorderStyle,
               @"none": @(UITextBorderStyleNone),
               @"line": @(UITextBorderStyleLine),
               @"bezel": @(UITextBorderStyleBezel),
               @"roundedRect": @(UITextBorderStyleRoundedRect))

NACRE_ENUM_MAP(TextFieldViewMode, UITextFieldViewMode,
               @"never": @(UITextFieldViewModeNever),
               @"whileEditing": @(UITextFieldViewModeWhileEditing),
               @"unlessEditing": @(UITextFieldViewModeUnlessEditing),
               @"always": @(UITextFieldViewModeAlways))

// The text field's content type. It is **NSString constants**, not an NS_ENUM, so it cannot go
// through NACRE_ENUM_MAP (that macro's values must be numbers); it has a table of its own.
//
// It tells the system what the field holds: username + password enables password AutoFill,
// oneTimeCode enables AutoFill of SMS verification codes. Without it none of that happens and the
// user has to type.
NSDictionary<NSString*, UITextContentType>* TextContentTypes() {
  static NSDictionary<NSString*, UITextContentType>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    // **A dictionary literal cannot be used.** Three of the constants (cellularIMEI1 /
    // cellularIMEI2 / cellularNAL) are API_AVAILABLE(ios(27.0)) and weak-link to nil on older
    // systems; inserting nil into @{} throws on the spot, and since that happens inside
    // dispatch_once, JS can neither catch it nor see any output, and the app exits with a
    // segmentation fault.
    //
    // On iOS 26.5 this crashed the first time textContentType was written to any text field,
    // whatever the value.
    //
    // So pairs are added one at a time and nil ones are skipped: on older versions those three
    // names are simply "unknown", and writing one gives a TypeError listing the valid values
    // instead of a crash.
    NSMutableDictionary<NSString*, UITextContentType>* out =
        [NSMutableDictionary dictionary];
#define NACRE_TCT(key, konst) if ((konst) != nil) out[key] = (konst);
    NACRE_TCT(@"addressCity", UITextContentTypeAddressCity)
    NACRE_TCT(@"addressCityAndState", UITextContentTypeAddressCityAndState)
    NACRE_TCT(@"addressState", UITextContentTypeAddressState)
    NACRE_TCT(@"birthdate", UITextContentTypeBirthdate)
    NACRE_TCT(@"birthdateDay", UITextContentTypeBirthdateDay)
    NACRE_TCT(@"birthdateMonth", UITextContentTypeBirthdateMonth)
    NACRE_TCT(@"birthdateYear", UITextContentTypeBirthdateYear)
    NACRE_TCT(@"cellularEID", UITextContentTypeCellularEID)
    NACRE_TCT(@"cellularIMEI", UITextContentTypeCellularIMEI)
    // The three below exist only from iOS 27, and both layers of protection are needed: #if covers
    // whether the SDK used to compile knows these names (with only @available, Xcode 26's SDK lacks
    // them and it does not even compile); @available covers whether the device it runs on has them.
#if defined(__IPHONE_OS_VERSION_MAX_ALLOWED) && __IPHONE_OS_VERSION_MAX_ALLOWED >= 270000
    if (@available(iOS 27.0, *)) {
      NACRE_TCT(@"cellularIMEI1", UITextContentTypeCellularIMEI1)
      NACRE_TCT(@"cellularIMEI2", UITextContentTypeCellularIMEI2)
      NACRE_TCT(@"cellularNAL", UITextContentTypeCellularNAL)
    }
#endif
    NACRE_TCT(@"countryName", UITextContentTypeCountryName)
    NACRE_TCT(@"creditCardExpiration", UITextContentTypeCreditCardExpiration)
    NACRE_TCT(@"creditCardExpirationMonth", UITextContentTypeCreditCardExpirationMonth)
    NACRE_TCT(@"creditCardExpirationYear", UITextContentTypeCreditCardExpirationYear)
    NACRE_TCT(@"creditCardFamilyName", UITextContentTypeCreditCardFamilyName)
    NACRE_TCT(@"creditCardGivenName", UITextContentTypeCreditCardGivenName)
    NACRE_TCT(@"creditCardMiddleName", UITextContentTypeCreditCardMiddleName)
    NACRE_TCT(@"creditCardName", UITextContentTypeCreditCardName)
    NACRE_TCT(@"creditCardNumber", UITextContentTypeCreditCardNumber)
    NACRE_TCT(@"creditCardSecurityCode", UITextContentTypeCreditCardSecurityCode)
    NACRE_TCT(@"creditCardType", UITextContentTypeCreditCardType)
    NACRE_TCT(@"dateTime", UITextContentTypeDateTime)
    NACRE_TCT(@"emailAddress", UITextContentTypeEmailAddress)
    NACRE_TCT(@"familyName", UITextContentTypeFamilyName)
    NACRE_TCT(@"flightNumber", UITextContentTypeFlightNumber)
    NACRE_TCT(@"fullStreetAddress", UITextContentTypeFullStreetAddress)
    NACRE_TCT(@"givenName", UITextContentTypeGivenName)
    NACRE_TCT(@"jobTitle", UITextContentTypeJobTitle)
    NACRE_TCT(@"location", UITextContentTypeLocation)
    NACRE_TCT(@"middleName", UITextContentTypeMiddleName)
    NACRE_TCT(@"name", UITextContentTypeName)
    NACRE_TCT(@"namePrefix", UITextContentTypeNamePrefix)
    NACRE_TCT(@"nameSuffix", UITextContentTypeNameSuffix)
    NACRE_TCT(@"newPassword", UITextContentTypeNewPassword)
    NACRE_TCT(@"nickname", UITextContentTypeNickname)
    NACRE_TCT(@"oneTimeCode", UITextContentTypeOneTimeCode)
    NACRE_TCT(@"organizationName", UITextContentTypeOrganizationName)
    NACRE_TCT(@"password", UITextContentTypePassword)
    NACRE_TCT(@"postalCode", UITextContentTypePostalCode)
    NACRE_TCT(@"shipmentTrackingNumber", UITextContentTypeShipmentTrackingNumber)
    NACRE_TCT(@"streetAddressLine1", UITextContentTypeStreetAddressLine1)
    NACRE_TCT(@"streetAddressLine2", UITextContentTypeStreetAddressLine2)
    NACRE_TCT(@"sublocality", UITextContentTypeSublocality)
    NACRE_TCT(@"telephoneNumber", UITextContentTypeTelephoneNumber)
    NACRE_TCT(@"url", UITextContentTypeURL)
    NACRE_TCT(@"username", UITextContentTypeUsername)
#undef NACRE_TCT
    table = out;
  });
  return table;
}

BOOL TextContentTypeFromName(NSString* name, UITextContentType* out) {
  if (![name isKindOfClass:NSString.class]) return NO;
  UITextContentType v = TextContentTypes()[name];
  if (v == nil) return NO;
  *out = v;
  return YES;
}

NSString* NameForTextContentType(UITextContentType value) {
  if (value == nil) return nil;
  for (NSString* key in TextContentTypes()) {
    if ([TextContentTypes()[key] isEqualToString:value]) return key;
  }
  return nil;
}

NSString* NamesForTextContentType(void) {
  return [TextContentTypes().allKeys componentsJoinedByString:@" / "];
}

}  // namespace nacre_bridge
