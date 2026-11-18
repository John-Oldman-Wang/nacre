// URL parsing. NSURLComponents + standardizedURL; unrelated to UIKit, so it is a file of its own.

#import "NacreBridge.h"

#import <os/log.h>

namespace nacre_bridge {

std::string ParseURL(const std::string& text, const std::string& base) {
  NSString* input = @(text.c_str());
  NSURL* url = nil;
  if (base.empty()) {
    url = [NSURL URLWithString:input];
    // Without a base it must be an absolute URL: we have no location, so a relative path has
    // nothing to resolve against
    if (url.scheme.length == 0) return "";
  } else {
    NSURL* baseURL = [NSURL URLWithString:@(base.c_str())];
    if (baseURL == nil || baseURL.scheme.length == 0) return "";
    url = [NSURL URLWithString:input relativeToURL:baseURL];
  }
  if (url == nil) return "";

  // Dot-segment normalization is left to the system: measured, standardizedURL matches WHATWG's
  // results, including edge cases like '//double' keeping its double slash and '/../x' not escaping
  // above the root.
  // Writing this loop in JS ourselves would be slow and error-prone ('//double' easily gets
  // collapsed to '/double').
  // absoluteURL must come before standardizedURL: standardizing a relative URL directly makes NSURL
  // clean up the relative part on its own first ('../y' -> 'y') and then combine it with the base,
  // giving /a/b/y instead of /a/y.
  NSURL* absolute = url.absoluteURL ?: url;
  NSURL* standardized = absolute.standardizedURL ?: absolute;
  NSURLComponents* c = [NSURLComponents componentsWithURL:standardized
                                  resolvingAgainstBaseURL:YES];
  if (c == nil || c.scheme.length == 0) return "";

  // Normalization is done entirely in this layer; the JS side is only a thin wrapper:
  //   1. scheme and host lowercased
  //   2. default port removed
  //   3. dot segments (standardizedURL above)
  NSString* scheme = c.scheme.lowercaseString;
  NSString* host = (c.percentEncodedHost ?: @"").lowercaseString;
  NSString* port = c.port != nil ? c.port.stringValue : @"";
  static NSDictionary<NSString*, NSString*>* defaultPorts = nil;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    defaultPorts = @{@"http" : @"80", @"https" : @"443", @"ws" : @"80",
                     @"wss" : @"443", @"ftp" : @"21"};
  });
  if (port.length > 0 && [defaultPorts[scheme] isEqualToString:port]) port = @"";

  NSString* path = c.percentEncodedPath ?: @"";
  // WHATWG: for a URL with a host, pathname is at least "/".
  // standardizedURL turns '/a/..' into an empty string, so that is fixed here as well.
  if (path.length == 0 && host.length > 0) path = @"/";

  NSMutableString* hostPort = [host mutableCopy];
  if (port.length > 0) [hostPort appendFormat:@":%@", port];

  // origin only means something for http(s); for everything else it is "null" (consistent with
  // WHATWG)
  NSString* origin = @"null";
  if (([scheme isEqualToString:@"http"] || [scheme isEqualToString:@"https"]) &&
      host.length > 0) {
    origin = [NSString stringWithFormat:@"%@://%@", scheme, hostPort];
  }

  NSDictionary* parts = @{
    @"protocol" : [scheme stringByAppendingString:@":"],
    @"username" : c.percentEncodedUser ?: @"",
    @"password" : c.percentEncodedPassword ?: @"",
    @"hostname" : host,
    @"host" : hostPort,
    @"port" : port,
    @"pathname" : path,
    @"search" : c.percentEncodedQuery.length > 0
                    ? [@"?" stringByAppendingString:c.percentEncodedQuery]
                    : @"",
    @"hash" : c.percentEncodedFragment.length > 0
                  ? [@"#" stringByAppendingString:c.percentEncodedFragment]
                  : @"",
    @"origin" : origin,
  };
  return EncodeJSON(parts);
}

// Class methods with arguments. Like instance methods, name is the full ObjC selector.

}  // namespace nacre_bridge
