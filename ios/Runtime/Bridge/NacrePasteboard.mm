// Pasteboard: strings on UIPasteboard.generalPasteboard.
//
// One domain per file, each entry point returns whether it claims the call. This domain is
// **registered** (the +load at the end of the file, see NacreRegisterDomain in NacreExtension.h);
// the core does not know about it, so every function is static. Events go out through
// NacreEmitEvent.
//
// Only strings for this step. Images, URLs, colors, multiple items and custom pasteboards are not
// done.

#import "NacreBridge.h"

#import <objc/runtime.h>

// Notification center observer. Holds no JS functions; the pasteboard object holds it through an
// associated object
@interface NacrePasteboardObserver : NSObject
@end

@implementation NacrePasteboardObserver

- (void)pasteboardChanged:(NSNotification*)note {
  UIPasteboard* pasteboard = [note.object isKindOfClass:UIPasteboard.class] ? note.object : nil;
  if (pasteboard != nil) nacre_bridge::NacreEmitEvent(pasteboard, "UIPasteboard", @"change");
}

- (void)dealloc {
  [NSNotificationCenter.defaultCenter removeObserver:self];
}

@end

static const void* kNacrePasteboardObserverKey = &kNacrePasteboardObserverKey;

namespace nacre_bridge {

// Class-level singleton: UIPasteboard.generalPasteboard
static nacre::NativeObjectRef PasteboardClassObject(const std::string& className,
                                                    const std::string& name) {
  if (className == "UIPasteboard" && name == "generalPasteboard") {
    return {NacreKeep(UIPasteboard.generalPasteboard), "UIPasteboard"};
  }
  return {};
}

static id ReadPasteboardProperty(id object, NSString* key) {
  if (![object isKindOfClass:UIPasteboard.class]) return nil;
  UIPasteboard* pasteboard = (UIPasteboard*)object;
  // Reading string really fetches the content: when it comes from another app, the system may ask
  // the user first.
  // hasStrings and changeCount are only queries and do not fetch the content
  if ([key isEqualToString:@"string"]) return pasteboard.string ?: (id)NSNull.null;
  if ([key isEqualToString:@"hasStrings"]) return @(pasteboard.hasStrings);
  if ([key isEqualToString:@"changeCount"]) return @(pasteboard.changeCount);
  return nil;
}

static BOOL WritePasteboardProperty(id object, NSString* key, id value,
                                    std::string* error) {
  if (![object isKindOfClass:UIPasteboard.class]) return NO;
  UIPasteboard* pasteboard = (UIPasteboard*)object;
  if ([key isEqualToString:@"string"]) {
    // JSON null decodes to nil. Pass it to UIKit as is: on the ObjC side this property is nullable,
    // and what writing nil does is UIKit's call; we do not invent our own "clear" semantics
    if (value != nil && ![value isKindOfClass:NSString.class]) {
      *error = "string must be a string or null";
      return YES;
    }
    pasteboard.string = value;
    return YES;
  }
  return NO;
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
  d.classes = {UIPasteboard.class};
  d.read = nacre_bridge::ReadPasteboardProperty;
  d.write = nacre_bridge::WritePasteboardProperty;
  d.classObject = nacre_bridge::PasteboardClassObject;
  d.subscribe = nacre_bridge::PasteboardSetSubscription;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
