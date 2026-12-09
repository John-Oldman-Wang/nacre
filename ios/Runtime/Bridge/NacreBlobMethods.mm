// Blob methods that go through the bridge: slice.
//
// Blob is a Web standard class (core/builtin/parts/23-fetch.js); its bytes live here in an NSData
// (NacreBlob, NacreExtension.h). Creating and reading a Blob have their own engine entry points
// (createBlob, readObjectAsync); its two properties are in NacrePropsResource.mm.
//
// One domain per file, each entry point returns whether it claims the call. This domain is
// registered (the +load at the end of the file, see NacreRegisterDomain in NacreExtension.h).

#import "NacreBridge.h"

namespace nacre_bridge {

// slice(start, end, type). The File API's arithmetic (negative indexes, clamping, rounding, the
// type's rules) is all done by the built-in script; what arrives here is a range already inside the
// Blob and the final type. This only checks it, and throws TypeError if it is not, rather than
// guessing
static bool BlobCallObject(id object, NSString* sel, const NacreArgs& args,
                           nacre::NativeObjectRef* out, std::string* error) {
  if (![object isKindOfClass:NacreBlob.class] || ![sel isEqualToString:@"slice"]) return false;
  NacreBlob* blob = (NacreBlob*)object;
  const NSInteger start = NACRE_INT(args.value(0), @"start");
  const NSInteger end = NACRE_INT(args.value(1), @"end");
  id type = args.value(2);
  const NSUInteger length = blob.data.length;
  if (start < 0 || end < start || (NSUInteger)end > length) {
    *error = "slice: the range " + std::to_string(start) + ".." + std::to_string(end) +
             " is not inside a Blob of " + std::to_string(length) + " bytes";
    return true;
  }
  if (![type isKindOfClass:NSString.class]) {
    *error = "slice: the type must be a string";
    return true;
  }
  // subdataWithRange: of an immutable NSData may share the bytes instead of copying. It raises
  // only when it cannot allocate (the range was checked above); out of memory is a RangeError
  NSData* bytes = nil;
  @try {
    bytes = [blob.data subdataWithRange:NSMakeRange((NSUInteger)start, (NSUInteger)(end - start))];
  } @catch (NSException* exception) {
    (void)exception;
    *error = NacreNamedError(@"RangeError",
                             [NSString stringWithFormat:@"out of memory: could not allocate %ld bytes",
                                                        (long)(end - start)]);
    return true;
  }
  NacreBlob* sliced = [NacreBlob new];
  sliced.data = bytes ?: [NSData data];
  sliced.type = type;
  *out = {NacreKeep(sliced), "Blob"};
  return true;
}

}  // namespace nacre_bridge

@interface NacreBlobDomain : NSObject
@end
@implementation NacreBlobDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "blob";
  d.classes = {NacreBlob.class};
  d.callObject = nacre_bridge::BlobCallObject;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
