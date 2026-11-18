// The contact picker: CNContactPickerViewController, plus the read-only values it returns,
// CNContact, CNLabeledValue, CNPhoneNumber and CNContactProperty, and CNContactFormatter, which
// joins a name into one line.
//
// This is a capability package (@nacrejs/contacts), compiled into its own framework, so it uses
// only the header meant for capability packages and doesn't touch the core's internal header.
//
// **CNContactStore must not appear in this file.** The picker runs in the system's own process and
// the app only gets the one contact the user selected, so it needs no contacts permission and
// hence no NSContactsUsageDescription: this package's manifest has an empty requires.infoPlist.
// As soon as the API for reading the whole contact store (CNContactStore) is used, that usage
// description becomes mandatory.
//
// Where each delegate method of this group went:
//   contactPickerDidCancel:                 -> the cancel event on the picker
//   contactPicker:didSelectContact:         -> contactselect, carrying contact
//   contactPicker:didSelectContacts:        -> contactsselect, carrying contacts
//   contactPicker:didSelectContactProperty: -> contactpropertyselect, carrying contactProperty
//   contactPicker:didSelectContactProperties: not bound
//
// The system decides the picker's mode by **which methods the delegate implements** (implementing
// the plural one means multiple selection). Here that maps to: whichever events JS listens to,
// the delegate answers that it implements the matching methods.
#import <Nacre/NacreExtension.h>

#import <Contacts/Contacts.h>
#import <ContactsUI/ContactsUI.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>

// Which JS class wraps a picker that has no existing wrapper
static const char* const kNacrePickerClass = "CNContactPickerViewController";

// The four event names. The JS side (PICKER_EVENTS in contacts.js) has the same table, used to
// add them to the error when a name is misspelled; change both together
static NSString* const kNacrePickerCancel = @"cancel";
static NSString* const kNacrePickerContact = @"contactselect";
static NSString* const kNacrePickerContacts = @"contactsselect";
static NSString* const kNacrePickerProperty = @"contactpropertyselect";

// The selected things are native objects. An event carrying an object has to go through a
// runtime-internal event (starting with @, not dispatched to listeners), and a handler registered
// in contacts.js attaches it to the event object and then dispatches: the core's event sink names
// the field of an object payload using a table hard-coded by event name, and new event names
// aren't in it
static NSString* const kNacrePickerContactInternal = @"@contactpicker:contact";
static NSString* const kNacrePickerContactsInternal = @"@contactpicker:contacts";
static NSString* const kNacrePickerPropertyInternal = @"@contactpicker:property";

// Associated object key: CNContactPickerViewController -> NacreContactPickerDelegate.
// The picker's delegate is weak, so something has to hold it
static const void* kNacreContactPickerDelegateKey = &kNacreContactPickerDelegateKey;

// The system dismissed the picker by itself (selected or cancelled), so send the runtime-internal
// @dismissed on its behalf. On receiving it, the JS side (the core's event sink) releases the
// "the presenting page holds it" edge according to the native truth. Same approach as the alerts
// domain (NacreAlerts.mm).
//
// Timing: the JS side reads presentedViewController, which still returns the picker halfway
// through dismissal, so send only after dismissal finishes. If dismissal is done when the callback
// arrives, send right away; if it is dismissing, wait for the transition to end; if it hasn't
// started (the header only says it "dismisses automatically after selection", not whether the
// callback or the dismissal comes first), look again a little later, for at most 3 seconds
static void NacreNotifyPickerDismissed(UIViewController* page, int attempt) {
  void (^emit)(void) = ^{
    nacre_bridge::NacreEmitEvent(page, kNacrePickerClass, @"@dismissed");
  };
  if (page.presentingViewController == nil) {
    emit();
    return;
  }
  if (page.isBeingDismissed) {
    id<UIViewControllerTransitionCoordinator> coordinator = page.transitionCoordinator;
    BOOL queued = coordinator != nil &&
        [coordinator animateAlongsideTransition:nil
                                     completion:^(id<UIViewControllerTransitionCoordinatorContext> context) {
                                       emit();
                                     }];
    if (!queued) emit();
    return;
  }
  if (attempt >= 30) return;
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(0.1 * NSEC_PER_SEC)),
                 dispatch_get_main_queue(), ^{
                   NacreNotifyPickerDismissed(page, attempt + 1);
                 });
}

// The header doesn't say which thread delegate methods come on. The event outlet and UIKit state
// can only be touched on the main thread
static void NacreOnMain(void (^block)(void)) {
  if (NSThread.isMainThread) {
    block();
  } else {
    dispatch_async(dispatch_get_main_queue(), block);
  }
}

// The picker's delegate. One per picker, installed at construction: the cancel method always
// answers "implemented", because whether or not anyone listens, @dismissed must be reported when
// the system dismisses the picker.
// Whether the three "selected" methods answer depends on whether the JS side listens to the
// matching events
@interface NacreContactPickerDelegate : NSObject <CNContactPickerDelegate>
/// Which events the JS side is listening to right now
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
/// Contacts returned by multiple selection, waiting for JS to fetch them (the event outlet can
/// carry only one object at a time). One entry per selection, first in first out
@property(nonatomic, strong) NSMutableArray<NSArray<CNContact*>*>* pendingContacts;
@end

@implementation NacreContactPickerDelegate

- (instancetype)init {
  if ((self = [super init])) {
    _types = [NSMutableSet set];
    _pendingContacts = [NSMutableArray array];
  }
  return self;
}

- (BOOL)respondsToSelector:(SEL)selector {
  if (selector == @selector(contactPicker:didSelectContact:)) {
    return [_types containsObject:kNacrePickerContact];
  }
  if (selector == @selector(contactPicker:didSelectContacts:)) {
    return [_types containsObject:kNacrePickerContacts];
  }
  if (selector == @selector(contactPicker:didSelectContactProperty:)) {
    return [_types containsObject:kNacrePickerProperty];
  }
  return [super respondsToSelector:selector];
}

// The event goes first, @dismissed after: the two dispatches are adjacent tasks on the main
// queue, and if the ownership edge were released first, a GC in between would take the listeners
// away along with the picker's wrapper
- (void)contactPickerDidCancel:(CNContactPickerViewController*)picker {
  NacreOnMain(^{
    if ([self.types containsObject:kNacrePickerCancel]) {
      nacre_bridge::NacreEmitEvent(picker, kNacrePickerClass, kNacrePickerCancel);
    }
    NacreNotifyPickerDismissed(picker, 0);
  });
}

- (void)contactPicker:(CNContactPickerViewController*)picker
     didSelectContact:(CNContact*)contact {
  NacreOnMain(^{
    nacre_bridge::NacreEmitEventWithObject(picker, kNacrePickerClass,
                                           kNacrePickerContactInternal, contact, "CNContact");
    NacreNotifyPickerDismissed(picker, 0);
  });
}

- (void)contactPicker:(CNContactPickerViewController*)picker
    didSelectContacts:(NSArray<CNContact*>*)contacts {
  NacreOnMain(^{
    [self.pendingContacts addObject:[contacts copy] ?: @[]];
    nacre_bridge::NacreEmitEvent(picker, kNacrePickerClass, kNacrePickerContactsInternal);
    NacreNotifyPickerDismissed(picker, 0);
  });
}

- (void)contactPicker:(CNContactPickerViewController*)picker
    didSelectContactProperty:(CNContactProperty*)contactProperty {
  NacreOnMain(^{
    nacre_bridge::NacreEmitEventWithObject(picker, kNacrePickerClass,
                                           kNacrePickerPropertyInternal, contactProperty,
                                           "CNContactProperty");
    NacreNotifyPickerDismissed(picker, 0);
  });
}

@end

namespace nacre_bridge {

NACRE_ENUM_MAP(ContactFormatterStyle, CNContactFormatterStyle,
               @"fullName": @(CNContactFormatterStyleFullName),
               @"phoneticFullName": @(CNContactFormatterStylePhoneticFullName))

// Contact field names (the CNContact…Key constants in CNContact.h). The JS side writes the names
// on the left. Measured, the values of these thirty constants are the property names themselves,
// but that's an implementation detail, so look them up by constant rather than handing the string
// from JS straight to the system.
//
// An ordered array of "name, constant" rather than a dictionary: listing the valid values in an
// error needs a stable order, here the header's order
static NSArray<NSArray<NSString*>*>* ContactKeyPairs(void) {
  static NSArray<NSArray<NSString*>*>* pairs;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    pairs = @[
      @[ @"identifier", CNContactIdentifierKey ],
      @[ @"namePrefix", CNContactNamePrefixKey ],
      @[ @"givenName", CNContactGivenNameKey ],
      @[ @"middleName", CNContactMiddleNameKey ],
      @[ @"familyName", CNContactFamilyNameKey ],
      @[ @"previousFamilyName", CNContactPreviousFamilyNameKey ],
      @[ @"nameSuffix", CNContactNameSuffixKey ],
      @[ @"nickname", CNContactNicknameKey ],
      @[ @"organizationName", CNContactOrganizationNameKey ],
      @[ @"departmentName", CNContactDepartmentNameKey ],
      @[ @"jobTitle", CNContactJobTitleKey ],
      @[ @"phoneticGivenName", CNContactPhoneticGivenNameKey ],
      @[ @"phoneticMiddleName", CNContactPhoneticMiddleNameKey ],
      @[ @"phoneticFamilyName", CNContactPhoneticFamilyNameKey ],
      @[ @"phoneticOrganizationName", CNContactPhoneticOrganizationNameKey ],
      @[ @"birthday", CNContactBirthdayKey ],
      @[ @"nonGregorianBirthday", CNContactNonGregorianBirthdayKey ],
      @[ @"note", CNContactNoteKey ],
      @[ @"imageData", CNContactImageDataKey ],
      @[ @"thumbnailImageData", CNContactThumbnailImageDataKey ],
      @[ @"imageDataAvailable", CNContactImageDataAvailableKey ],
      @[ @"contactType", CNContactTypeKey ],
      @[ @"phoneNumbers", CNContactPhoneNumbersKey ],
      @[ @"emailAddresses", CNContactEmailAddressesKey ],
      @[ @"postalAddresses", CNContactPostalAddressesKey ],
      @[ @"dates", CNContactDatesKey ],
      @[ @"urlAddresses", CNContactUrlAddressesKey ],
      @[ @"contactRelations", CNContactRelationsKey ],
      @[ @"socialProfiles", CNContactSocialProfilesKey ],
      @[ @"instantMessageAddresses", CNContactInstantMessageAddressesKey ],
    ];
  });
  return pairs;
}

// name -> constant. Returns nil when unknown (or not a string at all)
static NSString* ContactKeyFromName(id name) {
  if (![name isKindOfClass:NSString.class]) return nil;
  for (NSArray<NSString*>* pair in ContactKeyPairs()) {
    if ([pair[0] isEqualToString:name]) return pair[1];
  }
  return nil;
}

// constant -> name. Ones not in the table are passed as is: when the system adds new fields
// later, they must not be lost when the user selects one
static NSString* NameForContactKey(NSString* key) {
  for (NSArray<NSString*>* pair in ContactKeyPairs()) {
    if ([pair[1] isEqualToString:key]) return pair[0];
  }
  return key;
}

static NSString* NamesForContactKey(void) {
  NSMutableArray<NSString*>* names = [NSMutableArray array];
  for (NSArray<NSString*>* pair in ContactKeyPairs()) [names addObject:pair[0]];
  return [names componentsJoinedByString:@" / "];
}

// Scalar results cross the bridge as JSON text. A lone string has to be encoded too (quotes,
// escaping)
static std::string JSONText(id value) {
  if (value == nil || value == NSNull.null) return "null";
  NSData* data = [NSJSONSerialization dataWithJSONObject:value
                                                 options:NSJSONWritingFragmentsAllowed
                                                   error:nil];
  if (data == nil) return "null";
  return std::string((const char*)data.bytes, data.length);
}

// A string field on a contact. A contact the system returns doesn't necessarily carry every
// field, and reading one that wasn't fetched makes the system throw
// CNContactPropertyNotFetchedException; ask first, give null when not fetched, and the JS side
// reports it as TypeError
static id ContactText(CNContact* contact, NSString* key) {
  if (![contact isKeyAvailable:key]) return NSNull.null;
  id value = [contact valueForKey:key];
  return [value isKindOfClass:NSString.class] ? value : @"";
}

// Only string "values" can cross the bridge directly (email); a phone number is a CNPhoneNumber
// and goes through the object channel; other types (addresses, dates) aren't exposed yet, and
// both channels give null
static id TextValueOrNull(id value) {
  return [value isKindOfClass:NSString.class] ? value : NSNull.null;
}
static nacre::NativeObjectRef PhoneNumberOrNull(id value) {
  return {NacreKeep([value isKindOfClass:CNPhoneNumber.class] ? value : nil), "CNPhoneNumber"};
}

// ---- Properties ----
static id ReadContactsProperty(id object, NSString* key) {
  if ([object isKindOfClass:CNContactPickerViewController.class]) {
    CNContactPickerViewController* picker = (CNContactPickerViewController*)object;
    if ([key isEqualToString:@"displayedPropertyKeys"]) {
      NSArray<NSString*>* keys = picker.displayedPropertyKeys;
      if (keys == nil) return NSNull.null;
      NSMutableArray<NSString*>* names = [NSMutableArray array];
      for (NSString* k in keys) [names addObject:NameForContactKey(k)];
      return names;
    }
    // Other names (title, modalPresentationStyle…) belong to the page, handled by the core
    return nil;
  }
  if ([object isKindOfClass:CNContact.class]) {
    CNContact* contact = (CNContact*)object;
    if ([key isEqualToString:@"identifier"]) return contact.identifier ?: @"";
    if ([key isEqualToString:@"givenName"]) return ContactText(contact, CNContactGivenNameKey);
    if ([key isEqualToString:@"familyName"]) return ContactText(contact, CNContactFamilyNameKey);
    if ([key isEqualToString:@"organizationName"]) {
      return ContactText(contact, CNContactOrganizationNameKey);
    }
    return nil;
  }
  if ([object isKindOfClass:CNLabeledValue.class]) {
    CNLabeledValue* item = (CNLabeledValue*)object;
    if ([key isEqualToString:@"identifier"]) return item.identifier ?: @"";
    if ([key isEqualToString:@"label"]) return item.label ?: NSNull.null;
    if ([key isEqualToString:@"value"]) return TextValueOrNull(item.value);
    return nil;
  }
  if ([object isKindOfClass:CNPhoneNumber.class]) {
    if ([key isEqualToString:@"stringValue"]) {
      return ((CNPhoneNumber*)object).stringValue ?: @"";
    }
    return nil;
  }
  if ([object isKindOfClass:CNContactProperty.class]) {
    CNContactProperty* property = (CNContactProperty*)object;
    if ([key isEqualToString:@"key"]) return NameForContactKey(property.key ?: @"");
    if ([key isEqualToString:@"identifier"]) return property.identifier ?: NSNull.null;
    if ([key isEqualToString:@"label"]) return property.label ?: NSNull.null;
    if ([key isEqualToString:@"value"]) return TextValueOrNull(property.value);
    return nil;
  }
  return nil;
}

static BOOL WriteContactsProperty(id object, NSString* key, id value, std::string* error) {
  if (![object isKindOfClass:CNContactPickerViewController.class]) return NO;
  CNContactPickerViewController* picker = (CNContactPickerViewController*)object;
  if ([key isEqualToString:@"displayedPropertyKeys"]) {
    if (value == nil || value == NSNull.null) {
      picker.displayedPropertyKeys = nil;
      return YES;
    }
    if (![value isKindOfClass:NSArray.class]) {
      *error = "displayedPropertyKeys must be an array of contact key names or null";
      return YES;
    }
    NSMutableArray<NSString*>* keys = [NSMutableArray array];
    for (id name in (NSArray*)value) {
      NSString* k = ContactKeyFromName(name);
      if (k == nil) {
        *error = EnumError(key, name, NamesForContactKey());
        return YES;
      }
      [keys addObject:k];
    }
    picker.displayedPropertyKeys = keys;
    return YES;
  }
  return NO;
}

static nacre::NativeObjectRef ReadContactsObjectProperty(id object, const std::string& name) {
  if ([object isKindOfClass:CNLabeledValue.class]) {
    if (name == "value") return PhoneNumberOrNull(((CNLabeledValue*)object).value);
    return {};
  }
  if ([object isKindOfClass:CNContactProperty.class]) {
    CNContactProperty* property = (CNContactProperty*)object;
    if (name == "value") return PhoneNumberOrNull(property.value);
    if (name == "contact") return {NacreKeep(property.contact), "CNContact"};
    return {};
  }
  return {};
}

static void ReadContactsObjectArray(id object, const std::string& name,
                                    std::vector<nacre::NativeObjectRef>& refs) {
  if (![object isKindOfClass:CNContact.class]) return;
  CNContact* contact = (CNContact*)object;
  // Fields that weren't fetched aren't read (reading makes the system throw). The JS side has
  // already asked isKeyAvailable before reading
  if (name == "phoneNumbers" && [contact isKeyAvailable:CNContactPhoneNumbersKey]) {
    for (CNLabeledValue* item in contact.phoneNumbers) {
      refs.push_back({NacreKeep(item), "CNLabeledValue"});
    }
  } else if (name == "emailAddresses" && [contact isKeyAvailable:CNContactEmailAddressesKey]) {
    for (CNLabeledValue* item in contact.emailAddresses) {
      refs.push_back({NacreKeep(item), "CNLabeledValue"});
    }
  }
}

// ---- Methods ----
static bool ContactsCallMethod(id object, NSString* sel, const NacreArgs& args,
                               std::string* out, std::string* error) {
  if (![object isKindOfClass:CNContact.class]) return false;
  if ([sel isEqualToString:@"isKeyAvailable:"]) {
    *out = "null";
    NSString* key = ContactKeyFromName(args.value(0));
    if (key == nil) {
      *error = EnumError(@"isKeyAvailable", args.value(0), NamesForContactKey());
      return true;
    }
    *out = [(CNContact*)object isKeyAvailable:key] ? "true" : "false";
    return true;
  }
  return false;
}

static bool ContactsCallObjectArray(id object, NSString* sel, const NacreArgs& args,
                                    std::vector<nacre::NativeObjectRef>* out,
                                    std::string* error) {
  if (![object isKindOfClass:CNContactPickerViewController.class]) return false;
  // For the runtime's own use: takes the list of contacts returned by multiple selection. Gone after
  // one fetch
  if ([sel isEqualToString:@"nacre:takeSelectedContacts"]) {
    NacreContactPickerDelegate* d =
        objc_getAssociatedObject(object, kNacreContactPickerDelegateKey);
    NSArray<CNContact*>* contacts = d.pendingContacts.firstObject;
    if (contacts != nil) [d.pendingContacts removeObjectAtIndex:0];
    for (CNContact* contact in contacts) {
      out->push_back({NacreKeep(contact), "CNContact"});
    }
    return true;
  }
  return false;
}

// ---- Class methods ----
static bool ContactsClassCall(const std::string& className, NSString* sel,
                              const NacreArgs& args, std::string* out, std::string* error) {
  if (className == "CNLabeledValue" && [sel isEqualToString:@"localizedStringForLabel:"]) {
    *out = "null";
    id label = args.value(0);
    if (![label isKindOfClass:NSString.class]) {
      *error = "localizedStringForLabel needs a string label";
      return true;
    }
    *out = JSONText([CNLabeledValue localizedStringForLabel:label] ?: label);
    return true;
  }
  // nacre:ownership-exempt stringFromContact:style: —— only reads fields on the contact; doesn't hold it
  if (className == "CNContactFormatter" && [sel isEqualToString:@"stringFromContact:style:"]) {
    *out = "null";
    // Validate the style before the contact: a wrong style has nothing to do with the contact, and
    // each error is reported on its own
    CNContactFormatterStyle style;
    if (!ContactFormatterStyleFromName(args.value(1), &style)) {
      *error = EnumError(@"style", args.value(1), NamesForContactFormatterStyle());
      return true;
    }
    id given = args.object(0);
    if (![given isKindOfClass:CNContact.class]) {
      *error = "stringFromContact needs a CNContact";
      return true;
    }
    CNContact* contact = (CNContact*)given;
    // When the fields needed to join the name weren't fetched, the system throws. Ask first
    id<CNKeyDescriptor> required = [CNContactFormatter descriptorForRequiredKeysForStyle:style];
    if (![contact areKeysAvailable:@[required]]) {
      *error = "stringFromContact: this contact does not carry the name fields this style needs";
      return true;
    }
    *out = JSONText([CNContactFormatter stringFromContact:contact style:style]);
    return true;
  }
  return false;
}

// ---- Construction ----
static bool ContactsConstruct(const std::string& className, const NacreArgs& args,
                              nacre::NativeObjectRef* out, std::string* error) {
  if (className != "CNContactPickerViewController") return false;
  CNContactPickerViewController* picker = [[CNContactPickerViewController alloc] init];
  NacreContactPickerDelegate* d = [NacreContactPickerDelegate new];
  objc_setAssociatedObject(picker, kNacreContactPickerDelegateKey, d,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  picker.delegate = d;
  *out = {NacreKeep(picker), className};
  return true;
}

// ---- Subscriptions ----
static NacreSubscribed ContactsSetSubscription(id object, NSString* type, BOOL on, std::string* error) {
  if (![object isKindOfClass:CNContactPickerViewController.class]) return false;
  BOOL mine = [type isEqualToString:kNacrePickerCancel] ||
              [type isEqualToString:kNacrePickerContact] ||
              [type isEqualToString:kNacrePickerContacts] ||
              [type isEqualToString:kNacrePickerProperty];
  // Other names aren't claimed: it is a page, and the three modal events, the four appear and
  // disappear events, appearance changes and the runtime's own @dismissed subscription all belong
  // to the core and other domains. Names neither side knows are reported as errors by the core, and
  // the JS side adds these four names to the error (see contacts.js)
  if (!mine) return false;
  CNContactPickerViewController* picker = (CNContactPickerViewController*)object;
  NacreContactPickerDelegate* d = objc_getAssociatedObject(picker, kNacreContactPickerDelegateKey);
  if (d == nil) {
    // Not a picker created by the constructor above; the delegate isn't ours and events can't be sent
    *error = "addEventListener: this CNContactPickerViewController was not created by "
             "new CNContactPickerViewController(), so it cannot report selections";
    return true;
  }
  if (on) {
    [d.types addObject:type];
  } else {
    [d.types removeObject:type];
  }
  // Which methods the delegate implements has changed. Set it again so the picker asks again: the
  // header doesn't say when it asks, and this covers both the moment the delegate is set and the
  // moment it is presented
  picker.delegate = nil;
  picker.delegate = d;
  return true;
}

}  // namespace nacre_bridge

// ---- Registration ----
//
// +load is called automatically when the framework is loaded: when a project installs this
// package, the generated project embeds this framework, with no code needed in the host.
@interface NacreContactsDomain : NSObject
@end

@implementation NacreContactsDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "contacts";
  d.classes = {CNContactPickerViewController.class, CNContact.class, CNLabeledValue.class,
               CNPhoneNumber.class, CNContactProperty.class};
  d.read = nacre_bridge::ReadContactsProperty;
  d.write = nacre_bridge::WriteContactsProperty;
  d.readObject = nacre_bridge::ReadContactsObjectProperty;
  d.readObjectArray = nacre_bridge::ReadContactsObjectArray;
  d.call = nacre_bridge::ContactsCallMethod;
  d.callObjectArray = nacre_bridge::ContactsCallObjectArray;
  d.construct = nacre_bridge::ContactsConstruct;
  d.classCall = nacre_bridge::ContactsClassCall;
  d.subscribe = nacre_bridge::ContactsSetSubscription;
  nacre_bridge::NacreRegisterDomain(d);
  // The JS half (six classes) is under this framework's own Builtin/parts/
  nacre_bridge::NacreRegisterBuiltinParts(self);
}
@end
