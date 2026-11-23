// URL parsing: splits a URL into its parts per the web standard (WHATWG URL), using ada
// underneath.
//
// Only Android compiles this directory for now (android/runtime/src/main/cpp/CMakeLists.txt);
// the iOS project doesn't include it and iOS still uses NSURLComponents. Whether both platforms
// should use it is an open question. ada itself isn't in the repository; it is downloaded by
// android/scripts/fetch-ada.sh.
#pragma once

#include <string>

namespace nacre {

// Parses url. An empty base means no base: we have no location, so a relative URL has nothing to
// resolve against, and this case returns a parse failure.
//
// On success returns JSON of the parts, with the same fields as iOS's ParseURL (core's 22-url.js
// reads them): protocol, username, password, hostname, host, port, pathname, search, hash, origin.
// Returns an empty string on failure.
std::string ParseUrlParts(const std::string& url, const std::string& base);

}  // namespace nacre
