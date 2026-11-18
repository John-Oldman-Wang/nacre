// The iOS entry point of the Nacre runtime (an ObjC interface, for Swift to call).
#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

@interface NacreRuntime : NSObject

/// Starts the runtime: create the JS thread -> initialize V8 -> prepare the global object -> load
/// and run main.js.
/// @param directory the directory in the app bundle that holds the JS
- (void)startWithScriptsDirectory:(NSURL *)directory;

@end

NS_ASSUME_NONNULL_END
