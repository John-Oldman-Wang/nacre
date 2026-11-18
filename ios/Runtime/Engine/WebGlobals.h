// The base of the Web standard globals: TextEncoder / TextDecoder / atob / btoa / structuredClone.
//
// This layer depends only on V8, not on iOS, and needs nothing from the host: UTF-8 conversion
// and object serialization come with V8, and Base64 and the decoding state machine are in
// TextCodec.
#pragma once

#include <v8.h>

namespace nacre {

// Adds six functions to the native bridge object used by the built-in script:
//   utf8Encode(string)                 -> Uint8Array
//   utf8EncodeInto(string, Uint8Array) -> [read, written]
//   utf8Decode(input, state, flags)    -> string
//   base64Encode(string)               -> string, undefined if a character is above 0xFF
//   base64Decode(string)               -> string, undefined if invalid
//   structuredClone(value, isPlatformObject) -> the cloned value
//
// The same division of labor as the bridge's other functions: this does only the computing;
// argument conversion, the shape of the classes and error names live in the built-in script
// (Builtin/parts/28-web-globals.js).
void InstallWebGlobals(v8::Isolate* isolate, v8::Local<v8::Context> context,
                       v8::Local<v8::Object> bridge);

}  // namespace nacre
