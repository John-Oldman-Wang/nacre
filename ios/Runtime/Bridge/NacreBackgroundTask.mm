// One domain: background tasks. The native half of application.runBackgroundTask(work, { name })
// and application.backgroundTimeRemaining (the JS half is in 55-background-task.js).
//
// UIKit's approach is a pair of calls: beginBackgroundTaskWithName:expirationHandler: hands out a
// number, and endBackgroundTask: hands it back when done. After moving to the background, the
// system gives an app still holding a number some extra time (about 30 seconds, decided by the
// system). When time is nearly up, the system calls the expiration block, and the number must be
// handed back then, or the app is killed.
//
// The JS side wraps this pair as "pass a function; the task ends when it finishes". This file does
// only three things, through the class-method channel (class name UIApplication, no instance):
//
//   beginBackgroundTaskWithName:expirationHandler:   arguments: the name (may be null) and the
//       number of the JS block to call on expiration. Returns the task number; 0
//       (UIBackgroundTaskInvalid) when the system refuses
//   endBackgroundTask:          argument: the task number. Hands it back; a number already handed
//                               back does nothing
//   backgroundTimeRemaining     seconds left. In the foreground the system gives DBL_MAX; this
//                               gives null, which the JS side turns into Infinity (JSON can't
//                               write Infinity)
//
// On expiration: first call back into JS on the spot (NacreCallBlock; JS aborts the signal there
// and the listeners run), then hand the number back right after returning, without waiting for
// work's Promise. All on the main thread.
#import "NacreBridge.h"

namespace nacre_bridge {

// Numbers not yet handed back. Used only on the main thread
static NSMutableSet<NSNumber*>* ActiveBackgroundTasks(void) {
  static NSMutableSet<NSNumber*>* set = [NSMutableSet set];
  return set;
}

static void EndBackgroundTask(UIBackgroundTaskIdentifier task) {
  NSNumber* key = @(task);
  if (![ActiveBackgroundTasks() containsObject:key]) return;
  [ActiveBackgroundTasks() removeObject:key];
  [UIApplication.sharedApplication endBackgroundTask:task];
}

static bool BackgroundTaskClassCall(const std::string& className, NSString* sel,
                                    const NacreArgs& args, std::string* out, std::string* error) {
  if (className != "UIApplication") return false;
  if ([sel isEqualToString:@"beginBackgroundTaskWithName:expirationHandler:"]) {
    id name = args.value(0);
    if (name != nil && name != NSNull.null && ![name isKindOfClass:NSString.class]) {
      *error = "beginBackgroundTaskWithName: name must be a string or null";
      return true;
    }
    const NSInteger blockId = NACRE_INT(args.value(1), sel);
    __block UIBackgroundTaskIdentifier task = UIBackgroundTaskInvalid;
    task = [UIApplication.sharedApplication
        beginBackgroundTaskWithName:[name isKindOfClass:NSString.class] ? name : nil
                  expirationHandler:^{
                    // Already handed back (work finished first), so there's no JS to notify
                    if (![ActiveBackgroundTasks() containsObject:@(task)]) return;
                    NacreCallBlock(blockId, @"[]");
                    EndBackgroundTask(task);
                  }];
    if (task != UIBackgroundTaskInvalid) [ActiveBackgroundTasks() addObject:@(task)];
    *out = std::to_string((unsigned long)task);
    return true;
  }
  if ([sel isEqualToString:@"endBackgroundTask:"]) {
    const NSInteger task = NACRE_INT(args.value(0), sel);
    if (task > 0) EndBackgroundTask((UIBackgroundTaskIdentifier)task);
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"backgroundTimeRemaining"]) {
    const NSTimeInterval remaining = UIApplication.sharedApplication.backgroundTimeRemaining;
    *out = remaining >= DBL_MAX ? "null" : EncodeJSON(@(remaining));
    return true;
  }
  return false;
}

}  // namespace nacre_bridge

@interface NacreBackgroundTaskDomain : NSObject
@end
@implementation NacreBackgroundTaskDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "background-task";
  d.classCall = nacre_bridge::BackgroundTaskClassCall;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
