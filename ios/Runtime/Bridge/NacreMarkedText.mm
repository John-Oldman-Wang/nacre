// One domain: the input method's composition range. markedTextRange on UITextField / UITextView.
//
// UIKit gives a UITextRange (both ends are opaque UITextPositions); here it is converted to UTF-16
// code unit offsets from the start of the document, so the JS side sees an NSRange, like
// selectedRange. nil when not composing; null on the JS side.
#import "NacreBridge.h"

namespace nacre_bridge {

static id MarkedRangeToJSON(id<UITextInput> input) {
  UITextRange* marked = input.markedTextRange;
  if (marked == nil) return NSNull.null;
  NSInteger location = [input offsetFromPosition:input.beginningOfDocument toPosition:marked.start];
  NSInteger length = [input offsetFromPosition:marked.start toPosition:marked.end];
  return @{@"location": @(MAX(location, 0)), @"length": @(MAX(length, 0))};
}

static id ReadMarkedTextProperty(id object, NSString* key) {
  if (![key isEqualToString:@"markedTextRange"]) return nil;
  if ([object isKindOfClass:UITextField.class] || [object isKindOfClass:UITextView.class]) {
    return MarkedRangeToJSON((id<UITextInput>)object);
  }
  return nil;
}

}  // namespace nacre_bridge

@interface NacreMarkedTextDomain : NSObject
@end
@implementation NacreMarkedTextDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "marked-text";
  d.classes = {UITextField.class, UITextView.class};
  d.read = nacre_bridge::ReadMarkedTextProperty;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
