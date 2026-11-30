// One domain: uname(), Darwin's C function (<sys/utsname.h>) that reads kernel and hardware
// identifiers.
// The JS side is in 50-uname.js.
//
// The first C function to cross the bridge. It belongs to no class and borrows the class-method
// channel: the class name is "Darwin" (the system library the C function lives in, the name used by
// import Darwin in Swift). Darwin is not an ObjC class, just a marker for claiming the call here,
// and JS cannot see it.
//
// Returns a JSON object with five fields, which the JS side rebuilds into a plain object in the C
// struct's field order.
// uname's only error is EFAULT (bad buffer address); the buffer here is on the stack, so it cannot
// happen. If it ever returns -1 it is reported as is, rather than giving an empty result.
#import "NacreBridge.h"

#include <errno.h>
#include <string.h>
#include <sys/utsname.h>

namespace nacre_bridge {

// The fields are fixed-length C char arrays, and the kernel guarantees a terminating \0. All ASCII;
// if any byte is not valid UTF-8, read it as Latin-1 rather than dropping the field
static NSString* UtsField(const char* field) {
  NSString* text = [NSString stringWithCString:field encoding:NSUTF8StringEncoding];
  return text ?: [NSString stringWithCString:field encoding:NSISOLatin1StringEncoding];
}

static bool UnameClassCall(const std::string& className, NSString* sel, const NacreArgs& args,
                           std::string* out, std::string* error) {
  if (className != "Darwin" || ![sel isEqualToString:@"uname"]) return false;
  struct utsname info;
  if (uname(&info) != 0) {
    *error = std::string("uname failed: ") + strerror(errno);
    return true;
  }
  *out = EncodeJSON(@{
    @"sysname" : UtsField(info.sysname),
    @"nodename" : UtsField(info.nodename),
    @"release" : UtsField(info.release),
    @"version" : UtsField(info.version),
    @"machine" : UtsField(info.machine),
  });
  return true;
}

}  // namespace nacre_bridge

@interface NacreUnameDomain : NSObject
@end
@implementation NacreUnameDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "uname";
  d.classCall = nacre_bridge::UnameClassCall;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
