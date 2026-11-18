// A reference to a native object: the pointer plus its JS class name.
//
// It has a header of its own because it appears on two surfaces: the engine (Engine.h) uses it
// as an opaque pointer, and capability packages (NacreExtension.h) use it to hand their own
// objects to the engine. It depends on nothing: it knows neither V8 nor iOS.
#pragma once

#include <string>

namespace nacre {

// Engine treats it only as an opaque pointer; retain / release is done by the host.
//
// **It does not own the object.** Nobody holds it between the moment it is made and the moment
// the engine retains it, so on the iOS side the pointer always goes through NacreKeep(…) when it
// is made; a bare (__bridge void*) is not allowed.
struct NativeObjectRef {
  void* ptr = nullptr;     // id on iOS
  std::string class_name;  // The matching JS class name, such as "UIWindowScene"
};

}  // namespace nacre
