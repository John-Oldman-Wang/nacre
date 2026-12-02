// System alerts and the share sheet: UIAlertController (alerts and action sheets), UIAlertAction
// (buttons on an alert), UIActivityViewController (the system share sheet).
//
// One domain per file, each entry point returning "claimed or not". This domain is **registered**
// (+load at the end of the file; see NacreRegisterDomain in NacreExtension.h), and the core doesn't
// know it, so all functions are static.
//
// Both controllers are UIViewController subclasses; presenting and dismissing go through the core's
// existing presentViewController / dismissViewController, which this file doesn't touch.
//
// The three blocks of this ObjC group each went somewhere:
//   the handler of actionWithTitle:style:handler:      -> an event on the button
//   the block of addTextFieldWithConfigurationHandler: -> dropped; the text field is the return value
//   completionWithItemsHandler                         -> an event on the share sheet

#import "NacreBridge.h"

#import <objc/runtime.h>

// A button's state. UIAlertAction's handler can only be given at creation and can't be changed, so
// the handler is always installed and the subscribed flag decides whether to dispatch. The button
// holds it through an associated object, and the handler block captures it too; it has no reference
// to the button, so there's no cycle
@interface NacreAlertActionState : NSObject
@property(nonatomic) BOOL subscribed;
/// Which alerts this button was added to. Weak: the button doesn't hold the alert (the alert holds
/// the button). The public API doesn't let a button find its alert, yet after the button is tapped
/// we have to report "dismissed" on the alert's behalf
@property(nonatomic, strong) NSHashTable<UIAlertController*>* alerts;
@end

@implementation NacreAlertActionState
- (instancetype)init {
  if ((self = [super init])) _alerts = [NSHashTable weakObjectsHashTable];
  return self;
}
@end

// Associated object key: UIAlertAction -> NacreAlertActionState
static const void* kNacreAlertActionStateKey = &kNacreAlertActionStateKey;
// Associated object key: UIActivityViewController -> the result of the latest completion callback
// (a dictionary). The JS side takes it before dispatching complete; see AlertsCallMethod

namespace nacre_bridge {

NACRE_ENUM_MAP(AlertActionStyle, UIAlertActionStyle,
               @"default": @(UIAlertActionStyleDefault),
               @"cancel": @(UIAlertActionStyleCancel),
               @"destructive": @(UIAlertActionStyleDestructive))

NACRE_ENUM_MAP(AlertControllerStyle, UIAlertControllerStyle,
               @"actionSheet": @(UIAlertControllerStyleActionSheet),
               @"alert": @(UIAlertControllerStyleAlert))

NACRE_ENUM_MAP(AlertControllerSeverity, UIAlertControllerSeverity,
               @"default": @(UIAlertControllerSeverityDefault),
               @"critical": @(UIAlertControllerSeverityCritical))

// The system's built-in share activities. Values are NSString constants
// (com.apple.UIKit.activity.Mail…), and the type is **open** (NS_TYPED_EXTENSIBLE_ENUM): third-party
// share extensions have their own identifiers, not in this table. So on read, ones not in the table
// are given as their identifiers; on write, only names in the table are accepted
// nacre:enum-type ActivityType = UIActivityType
NACRE_STRING_ENUM_MAP(ActivityType,
                      @[@"postToFacebook", UIActivityTypePostToFacebook],
                      @[@"postToTwitter", UIActivityTypePostToTwitter],
                      @[@"postToWeibo", UIActivityTypePostToWeibo],
                      @[@"message", UIActivityTypeMessage],
                      @[@"mail", UIActivityTypeMail],
                      @[@"print", UIActivityTypePrint],
                      @[@"copyToPasteboard", UIActivityTypeCopyToPasteboard],
                      @[@"assignToContact", UIActivityTypeAssignToContact],
                      @[@"saveToCameraRoll", UIActivityTypeSaveToCameraRoll],
                      @[@"addToReadingList", UIActivityTypeAddToReadingList],
                      @[@"postToFlickr", UIActivityTypePostToFlickr],
                      @[@"postToVimeo", UIActivityTypePostToVimeo],
                      @[@"postToTencentWeibo", UIActivityTypePostToTencentWeibo],
                      @[@"airDrop", UIActivityTypeAirDrop],
                      @[@"openInIBooks", UIActivityTypeOpenInIBooks],
                      @[@"markupAsPDF", UIActivityTypeMarkupAsPDF],
                      @[@"sharePlay", UIActivityTypeSharePlay],
                      @[@"collaborationInviteWithLink", UIActivityTypeCollaborationInviteWithLink],
                      @[@"collaborationCopyLink", UIActivityTypeCollaborationCopyLink],
                      @[@"addToHomeScreen", UIActivityTypeAddToHomeScreen])

// Sections of the share sheet that can be hidden as a whole. A bitmask, so a string array on the JS
// side; the system currently defines only one bit
NACRE_MASK_MAP(ActivitySectionTypes, UIActivitySectionTypes,
               @"peopleSuggestions": @(UIActivitySectionTypesPeopleSuggestions))

// A button was tapped. The name is the same one UIButton and UIBarButtonItem use: all three are
// "the user tapped a button", and nobody should have to remember three names
static NSString* const kAlertActionEventName = @"click";
// The share sheet finished (something was shared, or the user closed it)
static NSString* const kActivityEventName = @"complete";

// The system dismissed a modal page by itself (the user tapped an alert button, or chose a
// destination in the share sheet), so send the runtime-internal @dismissed on its behalf. On
// receiving it, the JS side (the event sink in 17-scene.js) releases the "the presenting page holds
// it" edge according to the native truth.
//
// The core sends @dismissed itself through the presentation delegate
// (presentationControllerDidDismiss:), which only fires when the user **drags** the page away; and
// alerts don't allow a presentation delegate at all (see AlertsSetSubscription). So these two cases
// of the system dismissing are reported by this domain.
//
// Timing: send only after the page has really finished dismissing; the JS side reads
// presentedViewController, which still returns it halfway through. If dismissal is done when the
// callback arrives, send right away; if it is dismissing, wait for the transition to end; if it is
// still presented as normal, it isn't this one (the same button can be added to several alerts), so
// don't send
static void NotifyDismissedBySystem(UIViewController* page, const char* className) {
  void (^emit)(void) = ^{
    NacreEmitEvent(page, className, @"@dismissed");
  };
  if (page.presentingViewController == nil) {
    emit();
    return;
  }
  if (!page.isBeingDismissed) return;
  id<UIViewControllerTransitionCoordinator> coordinator = page.transitionCoordinator;
  BOOL queued = coordinator != nil &&
      [coordinator animateAlongsideTransition:nil
                                   completion:^(id<UIViewControllerTransitionCoordinatorContext> context) {
                                     emit();
                                   }];
  if (!queued) emit();
}

// A nullable string: null is nil, strings as is, other types fill in the error.
// Returns false when the value is unusable (error is already filled)
static bool NullableText(id value, NSString* what, NSString** out, std::string* error) {
  if (value == nil || value == NSNull.null) {
    *out = nil;
    return true;
  }
  if ([value isKindOfClass:NSString.class]) {
    *out = value;
    return true;
  }
  *error = [NSString stringWithFormat:@"%@ must be a string or null", what].UTF8String;
  return false;
}

// ---- Class methods: two factories ----
static bool AlertsClassCall(const std::string& className, NSString* sel,
                            const NacreArgs& args, nacre::NativeObjectRef* out,
                            std::string* error) {
  if (className == "UIAlertAction" &&
      [sel isEqualToString:@"actionWithTitle:style:handler:"]) {
    // A title is required: measured on iPhone, a button without a title throws the moment it is
    // created, in all three styles. An empty string is fine
    id title = args.value(0);
    if (![title isKindOfClass:NSString.class]) {
      *error = "actionWithTitle needs a string title";
      return true;
    }
    UIAlertActionStyle style;
    if (!AlertActionStyleFromName(args.value(1), &style)) {
      *error = EnumError(@"style", args.value(1), NamesForAlertActionStyle());
      return true;
    }
    NacreAlertActionState* state = [NacreAlertActionState new];
    // The handler receives this very button (measured: addAction: doesn't copy the button; the one in
    // the alert is the same object that was added), so the event is dispatched on it. The block doesn't
    // capture the button.
    //
    // Send the button's event first, then @dismissed on the alert's behalf. The order matters: the
    // button's wrapper is kept alive by the chain of ownership edges "presenter -> alert -> button",
    // which @dismissed breaks; if it broke first, a GC between the two dispatches would take the
    // listeners away along with the wrapper
    UIAlertAction* action =
        [UIAlertAction actionWithTitle:title
                                 style:style
                               handler:^(UIAlertAction* fired) {
                                 if (state.subscribed) {
                                   NacreEmitEvent(fired, "UIAlertAction", kAlertActionEventName);
                                 }
                                 for (UIAlertController* alert in state.alerts.allObjects) {
                                   NotifyDismissedBySystem(alert, "UIAlertController");
                                 }
                               }];
    objc_setAssociatedObject(action, kNacreAlertActionStateKey, state,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    *out = {NacreKeep(action), "UIAlertAction"};
    return true;
  }
  if (className == "UIAlertController" &&
      [sel isEqualToString:@"alertControllerWithTitle:message:preferredStyle:"]) {
    NSString* title = nil;
    NSString* message = nil;
    if (!NullableText(args.value(0), @"title", &title, error)) return true;
    if (!NullableText(args.value(1), @"message", &message, error)) return true;
    UIAlertControllerStyle style;
    if (!AlertControllerStyleFromName(args.value(2), &style)) {
      *error = EnumError(@"preferredStyle", args.value(2), NamesForAlertControllerStyle());
      return true;
    }
    *out = {NacreKeep([UIAlertController alertControllerWithTitle:title
                                                           message:message
                                                    preferredStyle:style]),
            "UIAlertController"};
    return true;
  }
  return false;
}

// ---- Construction: the share sheet ----
// One argument per item to share: images are objects, while text and URLs are wrapped on the JS side
// as { text } / { url }: both are strings, and without the wrapper this side couldn't tell which is
// a URL
static bool AlertsConstruct(const std::string& className, const NacreArgs& args,
                            nacre::NativeObjectRef* out, std::string* error) {
  if (className != "UIActivityViewController") return false;
  NSMutableArray* items = [NSMutableArray array];
  const NSUInteger count = args.values.count;
  for (NSUInteger i = 0; i < count; i++) {
    id given = args.object(i);
    if ([given isKindOfClass:UIImage.class]) {
      [items addObject:given];
      continue;
    }
    id spec = args.value(i);
    id text = [spec isKindOfClass:NSDictionary.class] ? spec[@"text"] : nil;
    id url = [spec isKindOfClass:NSDictionary.class] ? spec[@"url"] : nil;
    if ([text isKindOfClass:NSString.class]) {
      [items addObject:text];
      continue;
    }
    NSURL* parsed = [url isKindOfClass:NSString.class] ? [NSURL URLWithString:url] : nil;
    if (parsed != nil) {
      [items addObject:parsed];
      continue;
    }
    *error = [NSString stringWithFormat:@"activityItems[%lu] must be a string, a URL or a UIImage",
                                        (unsigned long)i]
                 .UTF8String;
    return true;
  }
  UIActivityViewController* sheet =
      [[UIActivityViewController alloc] initWithActivityItems:items
                                        applicationActivities:nil];
  // The completion callback is installed here without waiting for JS to subscribe: the header says the
  // system clears it after one use, so it is inherently one-shot, with no room for "install once
  // subscribed".
  // The result is first recorded on the sheet, then an event without data is sent; before dispatching,
  // the JS side takes the result and attaches it to the event object (see 50-alerts.js).
  // NacreEmitEventWithJSON isn't used directly: the core's event sink only recognizes the payload
  // shapes it knows, and others would be dropped
  __weak UIActivityViewController* weakSheet = sheet;
  sheet.completionWithItemsHandler =
      ^(UIActivityType activityType, BOOL completed, NSArray* returnedItems,
        NSError* activityError) {
        UIActivityViewController* strongSheet = weakSheet;
        if (strongSheet == nil) return;
        id type = NSNull.null;
        if (activityType != nil) type = NameForActivityType(activityType) ?: activityType;
        id failure = NSNull.null;
        if (activityError != nil) {
          failure = @{
            @"message": activityError.localizedDescription ?: @"",
            @"code": @(activityError.code),
            @"domain": activityError.domain ?: @"",
          };
        }
        NSDictionary* result = @{
          @"activityType": type,
          @"completed": @(completed),
          @"activityError": failure,
        };
        NacreEmitEventWithJSON(strongSheet, "UIActivityViewController", kActivityEventName,
                               @(EncodeJSON(result).c_str()),
                               "UIActivityViewControllerCompletionEvent");
        // After the user chooses a destination, the system dismisses the sheet itself, which has to be
        // reported just like alerts. Also queued after complete
        NotifyDismissedBySystem(strongSheet, "UIActivityViewController");
      };
  *out = {NacreKeep(sheet), className};
  return true;
}

// ---- Subscriptions ----

// The four page appear / disappear events belong to the core's appearance domain (it replaces
// UIViewController's methods, which alerts and the share sheet also go through). They are passed
// through to it here: answering "unknown" in the alert branch would stop dispatch here, so the
// subscription would succeed but the events would never come (the camera package NacreCamera.mm
// passes them through too)
static BOOL IsAppearanceEventName(NSString* type) {
  return [@[@"beforeappear", @"appear", @"beforedisappear", @"disappear"] containsObject:type];
}

static NacreSubscribed AlertsSetSubscription(id object, NSString* type, BOOL on, std::string* error) {
  if ([object isKindOfClass:UIAlertAction.class]) {
    if (![type isEqualToString:kAlertActionEventName]) {
      return NacreSubscribed::UnknownEvent;
    }
    NacreAlertActionState* state = objc_getAssociatedObject(object, kNacreAlertActionStateKey);
    if (state == nil) {
      // Not a button created by the factory above; the handler isn't ours and events can't be sent
      *error = "addEventListener: this UIAlertAction was not created by "
               "UIAlertAction.actionWithTitle, so it cannot report taps";
      return true;
    }
    state.subscribed = on;
    return true;
  }
  if ([object isKindOfClass:UIActivityViewController.class]) {
    // The completion callback was installed at construction; there's nothing to switch here
    if ([type isEqualToString:kActivityEventName]) return true;
    // It is a page too: the three modal events (and the runtime's own @dismissed subscription) and the
    // four appear / disappear events belong to the core
    if ([type hasPrefix:@"@"] || IsPresentationEventName(type) || IsAppearanceEventName(type)) return false;
    return NacreSubscribed::UnknownEvent;
  }
  if ([object isKindOfClass:UIAlertController.class]) {
    // Subscriptions on an alert are **all claimed here**; none may fall through to the core's page
    // branch: that branch would attach a presentation delegate to this page
    // (presentationController.delegate = …), and measured, the system doesn't allow touching an alert's
    // presentation delegate; even writing nil throws
    // NSInternalInconsistencyException ("The presentation controller of an
    // alert controller presenting as an alert must not have its delegate
    // modified"). This crashes in practice: the core keeps a standing @dismissed subscription on every
    // presented page and installs the delegate in present's completion, where nothing guards it.
    //
    // @dismissed: claimed, does nothing. When the system dismisses the alert, the button's handler
    // reports it (see NotifyDismissedBySystem).
    if ([type isEqualToString:@"@dismissed"]) return true;
    // The four appear / disappear events are passed through to the core's appearance domain: it replaces
    // the page's methods and doesn't touch the presentation delegate
    if (IsAppearanceEventName(type)) return false;
    // Every other name is rejected, including the page's beforedismiss / dismiss / dismissattempt: they
    // depend on that very delegate. Measured, the delegate can be changed on an action sheet that isn't
    // presented, but whether a really presented one on iPhone uses the same presentation controller
    // wasn't measured, so both styles are treated alike.
    // They wouldn't be dispatched even if listened to: the system doesn't let us know when it dismisses
    // an alert; listen to the button's click instead
    return NacreSubscribed::UnknownEvent;
  }
  return false;
}

// ---- Properties ----
// UIAlertController's title isn't here: it is UIViewController's title, which the core already
// binds
static id ReadAlertsProperty(id object, NSString* key) {
  if ([object isKindOfClass:UIAlertAction.class]) {
    UIAlertAction* action = (UIAlertAction*)object;
    if ([key isEqualToString:@"title"]) return action.title ?: NSNull.null;
    if ([key isEqualToString:@"style"]) return NameForAlertActionStyle(action.style);
    if ([key isEqualToString:@"isEnabled"]) return @(action.isEnabled);
    return nil;
  }
  if ([object isKindOfClass:UIAlertController.class]) {
    UIAlertController* alert = (UIAlertController*)object;
    if ([key isEqualToString:@"message"]) return alert.message ?: NSNull.null;
    if ([key isEqualToString:@"preferredStyle"]) {
      return NameForAlertControllerStyle(alert.preferredStyle);
    }
    if ([key isEqualToString:@"severity"]) return NameForAlertControllerSeverity(alert.severity);
    return nil;
  }
  if ([object isKindOfClass:UIActivityViewController.class]) {
    UIActivityViewController* sheet = (UIActivityViewController*)object;
    if ([key isEqualToString:@"excludedActivityTypes"]) {
      NSArray<UIActivityType>* excluded = sheet.excludedActivityTypes;
      if (excluded == nil) return NSNull.null;
      NSMutableArray<NSString*>* names = [NSMutableArray array];
      for (UIActivityType type in excluded) {
        [names addObject:NameForActivityType(type) ?: type];
      }
      return names;
    }
    if ([key isEqualToString:@"excludedActivitySectionTypes"]) {
      return NamesInActivitySectionTypes(sheet.excludedActivitySectionTypes);
    }
    if ([key isEqualToString:@"allowsProminentActivity"]) {
      return @(sheet.allowsProminentActivity);
    }
    return nil;
  }
  return nil;
}

static BOOL WriteAlertsProperty(id object, NSString* key, id value, std::string* error) {
  if ([object isKindOfClass:UIAlertAction.class]) {
    if ([key isEqualToString:@"isEnabled"]) {
      ((UIAlertAction*)object).enabled = NACRE_BOOL(value, key);
      return YES;
    }
    return NO;
  }
  if ([object isKindOfClass:UIAlertController.class]) {
    UIAlertController* alert = (UIAlertController*)object;
    if ([key isEqualToString:@"message"]) {
      NSString* message = nil;
      if (NullableText(value, key, &message, error)) alert.message = message;
      return YES;
    }
    if ([key isEqualToString:@"severity"]) {
      UIAlertControllerSeverity severity;
      if (!AlertControllerSeverityFromName(value, &severity)) {
        *error = EnumError(key, value, NamesForAlertControllerSeverity());
        return YES;
      }
      alert.severity = severity;
      return YES;
    }
    return NO;
  }
  if ([object isKindOfClass:UIActivityViewController.class]) {
    UIActivityViewController* sheet = (UIActivityViewController*)object;
    if ([key isEqualToString:@"excludedActivityTypes"]) {
      if (value == nil || value == NSNull.null) {
        sheet.excludedActivityTypes = nil;
        return YES;
      }
      if (![value isKindOfClass:NSArray.class]) {
        *error = "excludedActivityTypes must be an array of activity type names or null";
        return YES;
      }
      NSMutableArray<UIActivityType>* types = [NSMutableArray array];
      for (id name in (NSArray*)value) {
        UIActivityType type = ActivityTypeFromName(name);
        if (type == nil) {
          *error = EnumError(key, name, NamesForActivityType());
          return YES;
        }
        [types addObject:type];
      }
      sheet.excludedActivityTypes = types;
      return YES;
    }
    if ([key isEqualToString:@"excludedActivitySectionTypes"]) {
      UIActivitySectionTypes sections;
      id bad = nil;
      if (!ActivitySectionTypesFromNames(value, &sections, &bad)) {
        if (bad != nil) {
          *error = EnumError(key, bad, NamesForActivitySectionTypes());
        } else {
          *error = "excludedActivitySectionTypes must be an array of section names";
        }
        return YES;
      }
      sheet.excludedActivitySectionTypes = sections;
      return YES;
    }
    if ([key isEqualToString:@"allowsProminentActivity"]) {
      sheet.allowsProminentActivity = NACRE_BOOL(value, key);
      return YES;
    }
    return NO;
  }
  return NO;
}

static nacre::NativeObjectRef ReadAlertsObjectProperty(id object, const std::string& name) {
  if (![object isKindOfClass:UIAlertController.class]) return {};
  if (name == "preferredAction") {
    return {NacreKeep(((UIAlertController*)object).preferredAction), "UIAlertAction"};
  }
  return {};
}

static bool WriteAlertsObjectProperty(id object, const std::string& name, id value,
                                      std::string* error) {
  if (![object isKindOfClass:UIAlertController.class]) return false;
  if (name == "preferredAction") {
    UIAlertController* alert = (UIAlertController*)object;
    if (value != nil && ![value isKindOfClass:UIAlertAction.class]) {
      ObjectTypeError(name, "UIAlertAction", true, error);
      return true;
    }
    // Measured: writing a button that isn't in actions makes the system throw
    // NSInternalInconsistencyException. Stop it here first with a message that explains the reason
    if (value != nil && ![alert.actions containsObject:value]) {
      *error = "preferredAction must be one of this alert's actions; add it with "
               "addAction() first";
      return true;
    }
    alert.preferredAction = (UIAlertAction*)value;
    return true;
  }
  return false;
}

static void ReadAlertsObjectArray(id object, const std::string& name,
                                  std::vector<nacre::NativeObjectRef>& refs) {
  if (![object isKindOfClass:UIAlertController.class]) return;
  UIAlertController* alert = (UIAlertController*)object;
  if (name == "actions") {
    for (UIAlertAction* action in alert.actions) {
      refs.push_back({NacreKeep(action), "UIAlertAction"});
    }
  } else if (name == "textFields") {
    // Measured: these are a private subclass of UITextField, wrapped as UITextField.
    // On an action sheet this property reads as an empty array
    for (UITextField* field in alert.textFields) {
      refs.push_back({NacreKeep(field), "UITextField"});
    }
  }
}

// ---- Methods ----
static bool AlertsCallMethod(id object, NSString* sel, const NacreArgs& args,
                             std::string* out, std::string* error) {
  if ([object isKindOfClass:UIAlertController.class]) {
    UIAlertController* alert = (UIAlertController*)object;
    if ([sel isEqualToString:@"addAction:"]) {
      *out = "null";
      id given = args.object(0);
      if (![given isKindOfClass:UIAlertAction.class]) {
        *error = "addAction needs a UIAlertAction";
        return true;
      }
      UIAlertAction* action = (UIAlertAction*)given;
      // Measured: adding a second cancel-style button makes the system throw
      // NSInternalInconsistencyException. Stop it first
      if (action.style == UIAlertActionStyleCancel) {
        for (UIAlertAction* existing in alert.actions) {
          if (existing.style == UIAlertActionStyleCancel) {
            *error = "addAction: an alert can have only one action with the cancel style";
            return true;
          }
        }
      }
      [alert addAction:action];
      // Record which alert this button is in, so after it is tapped we can report "dismissed" on the
      // alert's behalf
      NacreAlertActionState* state =
          objc_getAssociatedObject(action, kNacreAlertActionStateKey);
      [state.alerts addObject:alert];
      return true;
    }
    if ([sel isEqualToString:@"addTextFieldWithConfigurationHandler:"]) {
      *out = "null";
      // Measured: adding a text field to an action sheet makes the system throw
      // NSInternalInconsistencyException
      if (alert.preferredStyle != UIAlertControllerStyleAlert) {
        *error = "addTextField: text fields can only be added to an alert whose "
                 "preferredStyle is \"alert\"";
        return true;
      }
      // The configuration block is passed as nil: measured, the text field is already created by this
      // line, and JS gets it from textFields and configures it, with the same effect
      [alert addTextFieldWithConfigurationHandler:nil];
      return true;
    }
    return false;
  }
  return false;
}

}  // namespace nacre_bridge

// ---- Registration ----
@interface NacreAlertsDomain : NSObject
@end
@implementation NacreAlertsDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "alerts";
  d.classes = {UIAlertAction.class, UIAlertController.class, UIActivityViewController.class};
  d.read = nacre_bridge::ReadAlertsProperty;
  d.write = nacre_bridge::WriteAlertsProperty;
  d.readObject = nacre_bridge::ReadAlertsObjectProperty;
  d.writeObject = nacre_bridge::WriteAlertsObjectProperty;
  d.readObjectArray = nacre_bridge::ReadAlertsObjectArray;
  d.call = nacre_bridge::AlertsCallMethod;
  d.construct = nacre_bridge::AlertsConstruct;
  d.classCallObject = nacre_bridge::AlertsClassCall;
  d.subscribe = nacre_bridge::AlertsSetSubscription;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
