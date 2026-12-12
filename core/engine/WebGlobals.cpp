#include "WebGlobals.h"

#include <v8-array-buffer.h>
#include <v8-container.h>
#include <v8-exception.h>
#include <v8-function.h>
#include <v8-typed-array.h>
#include <v8-value-serializer.h>

#include <cstdlib>
#include <memory>
#include <string>
#include <vector>
#include <utility>
#include <vector>

#include "TextCodec.h"

namespace nacre {

namespace {

v8::Local<v8::String> Str(v8::Isolate* isolate, const char* text) {
  return v8::String::NewFromUtf8(isolate, text).ToLocalChecked();
}

void ThrowTypeError(v8::Isolate* isolate, const char* message) {
  isolate->ThrowException(v8::Exception::TypeError(Str(isolate, message)));
}

void ThrowRangeError(v8::Isolate* isolate, const char* message) {
  isolate->ThrowException(v8::Exception::RangeError(Str(isolate, message)));
}

// Builds a string from content whose characters are all at most 0xFF. When too long (past V8's
// string limit), throws RangeError and returns false
bool ReturnOneByteString(const v8::FunctionCallbackInfo<v8::Value>& info,
                         const std::string& bytes, const char* too_long) {
  v8::Isolate* isolate = info.GetIsolate();
  v8::Local<v8::String> result;
  if (bytes.size() > static_cast<size_t>(v8::String::kMaxLength) ||
      !v8::String::NewFromOneByte(isolate, reinterpret_cast<const uint8_t*>(bytes.data()),
                                  v8::NewStringType::kNormal, static_cast<int>(bytes.size()))
           .ToLocal(&result)) {
    ThrowRangeError(isolate, too_long);
    return false;
  }
  info.GetReturnValue().Set(result);
  return true;
}

// Takes the low 8 bits of each code unit of the string. Make sure beforehand that it has only
// characters up to 0xFF
std::vector<uint8_t> OneByteContents(v8::Isolate* isolate, v8::Local<v8::String> text) {
  const uint32_t length = static_cast<uint32_t>(text->Length());
  std::vector<uint8_t> bytes(length);
  if (length > 0) text->WriteOneByteV2(isolate, 0, length, bytes.data());
  return bytes;
}

// ---------------------------------------------------------------------------
// TextEncoder
// ---------------------------------------------------------------------------

// utf8Encode(string) -> Uint8Array
//
// V8's own UTF-8 conversion. kReplaceInvalidUtf8 writes a lone surrogate as the three bytes of
// U+FFFD; without it, the surrogate's own three-byte form is written, which isn't valid UTF-8.
// The length comes from Utf8LengthV2 first: a lone surrogate is three bytes whether replaced or
// not, so its number is exactly the byte count to write with replacement
void Utf8Encode(const v8::FunctionCallbackInfo<v8::Value>& info) {
  v8::Isolate* isolate = info.GetIsolate();
  if (info.Length() < 1 || !info[0]->IsString()) return;  // Converting to a string is the JS side's job
  v8::Local<v8::String> text = info[0].As<v8::String>();

  const size_t length = text->Utf8LengthV2(isolate);
  v8::Local<v8::ArrayBuffer> buffer;
  if (!v8::ArrayBuffer::MaybeNew(isolate, length).ToLocal(&buffer)) {
    ThrowRangeError(isolate, "TextEncoder.encode: could not allocate the result");
    return;
  }
  if (length > 0) {
    text->WriteUtf8V2(isolate, static_cast<char*>(buffer->Data()), length,
                      v8::String::WriteFlags::kReplaceInvalidUtf8);
  }
  info.GetReturnValue().Set(v8::Uint8Array::New(buffer, 0, length));
}

// utf8EncodeInto(string, Uint8Array) -> [read, written]
//
// Given a capacity, WriteUtf8V2 writes only whole characters that fit, never half of one; it
// also reports how many code units it processed, which is exactly the read encodeInto wants.
// It writes **the range the view covers**: byteOffset counts
void Utf8EncodeInto(const v8::FunctionCallbackInfo<v8::Value>& info) {
  v8::Isolate* isolate = info.GetIsolate();
  v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
  if (info.Length() < 2 || !info[0]->IsString()) return;
  if (!info[1]->IsUint8Array()) {
    ThrowTypeError(isolate, "TextEncoder.encodeInto: the destination must be a Uint8Array");
    return;
  }
  v8::Local<v8::String> text = info[0].As<v8::String>();
  v8::Local<v8::Uint8Array> view = info[1].As<v8::Uint8Array>();

  const size_t capacity = view->ByteLength();
  size_t read = 0;
  size_t written = 0;
  if (capacity > 0 && text->Length() > 0) {
    char* dest = static_cast<char*>(view->Buffer()->Data()) + view->ByteOffset();
    written = text->WriteUtf8V2(isolate, dest, capacity,
                                v8::String::WriteFlags::kReplaceInvalidUtf8, &read);
  }

  v8::Local<v8::Array> result = v8::Array::New(isolate, 2);
  if (result->Set(ctx, 0, v8::Number::New(isolate, static_cast<double>(read))).IsNothing() ||
      result->Set(ctx, 1, v8::Number::New(isolate, static_cast<double>(written))).IsNothing()) {
    return;
  }
  info.GetReturnValue().Set(result);
}

// ---------------------------------------------------------------------------
// TextDecoder
// ---------------------------------------------------------------------------

// Two things agreed with the built-in script; change one side and you must change the other:
//   flags: 1 = fatal, 2 = ignoreBOM, 4 = stream
//   state: a 5-byte Uint8Array, one per TextDecoder, holding the state between two decode
//          calls: [0] number of pending bytes, [1..3] those bytes, [4] whether the BOM was seen
constexpr int kFlagFatal = 1;
constexpr int kFlagIgnoreBOM = 2;
constexpr int kFlagStream = 4;
constexpr size_t kStateSize = 5;

// utf8Decode(input, state, flags) -> string
//
// input is undefined (treated as empty), an ArrayBuffer, a SharedArrayBuffer or any view;
// other types throw TypeError. It reads the range the view covers.
void Utf8Decode(const v8::FunctionCallbackInfo<v8::Value>& info) {
  v8::Isolate* isolate = info.GetIsolate();
  v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
  if (info.Length() < 3 || !info[1]->IsUint8Array()) return;
  v8::Local<v8::Uint8Array> state_view = info[1].As<v8::Uint8Array>();
  if (state_view->ByteLength() < kStateSize) return;
  const int flags = info[2]->Int32Value(ctx).FromMaybe(0);

  // Get hold of both buffers first, then take the pointers: Buffer() may have to allocate
  // off-heap storage for a small typed array on the spot
  v8::Local<v8::Value> input = info[0];
  v8::Local<v8::ArrayBuffer> state_buffer = state_view->Buffer();
  const uint8_t* data = nullptr;
  size_t length = 0;
  if (input->IsUndefined()) {
    // Not given: an empty chunk
  } else if (input->IsArrayBufferView()) {
    v8::Local<v8::ArrayBufferView> view = input.As<v8::ArrayBufferView>();
    length = view->ByteLength();  // 0 for a view whose buffer was transferred away
    if (length > 0) {
      data = static_cast<const uint8_t*>(view->Buffer()->Data()) + view->ByteOffset();
    }
  } else if (input->IsArrayBuffer()) {
    v8::Local<v8::ArrayBuffer> buffer = input.As<v8::ArrayBuffer>();
    length = buffer->ByteLength();
    data = static_cast<const uint8_t*>(buffer->Data());
  } else if (input->IsSharedArrayBuffer()) {
    v8::Local<v8::SharedArrayBuffer> buffer = input.As<v8::SharedArrayBuffer>();
    length = buffer->ByteLength();
    data = static_cast<const uint8_t*>(buffer->Data());
  } else {
    ThrowTypeError(isolate,
                   "TextDecoder.decode: the input must be an ArrayBuffer, a SharedArrayBuffer "
                   "or a view on one (Uint8Array, DataView, ...)");
    return;
  }
  if (data == nullptr) length = 0;

  uint8_t* raw_state = static_cast<uint8_t*>(state_buffer->Data()) + state_view->ByteOffset();
  Utf8StreamState state;
  state.pending_count = raw_state[0] <= 3 ? raw_state[0] : 0;
  state.pending[0] = raw_state[1];
  state.pending[1] = raw_state[2];
  state.pending[2] = raw_state[3];
  state.bom_seen = raw_state[4] != 0;

  Utf8DecodeOptions options;
  options.fatal = (flags & kFlagFatal) != 0;
  options.ignore_bom = (flags & kFlagIgnoreBOM) != 0;
  options.stream = (flags & kFlagStream) != 0;

  std::u16string text;
  const bool ok = DecodeUtf8(data, length, options, &state, &text);

  // Write the state back whether or not it succeeded: on failure the decoder has already reset it
  raw_state[0] = state.pending_count;
  raw_state[1] = state.pending[0];
  raw_state[2] = state.pending[1];
  raw_state[3] = state.pending[2];
  raw_state[4] = state.bom_seen ? 1 : 0;

  if (!ok) {
    ThrowTypeError(isolate, "TextDecoder.decode: the input is not valid UTF-8");
    return;
  }
  v8::Local<v8::String> result;
  if (text.size() > static_cast<size_t>(v8::String::kMaxLength) ||
      !v8::String::NewFromTwoByte(isolate, reinterpret_cast<const uint16_t*>(text.data()),
                                  v8::NewStringType::kNormal, static_cast<int>(text.size()))
           .ToLocal(&result)) {
    ThrowRangeError(isolate, "TextDecoder.decode: the decoded string is too long");
    return;
  }
  info.GetReturnValue().Set(result);
}

// ---------------------------------------------------------------------------
// btoa / atob
// ---------------------------------------------------------------------------

// base64Encode(string) -> string
// Returns nothing (undefined) when a character's code point is above 0xFF, and the JS side
// throws InvalidCharacterError from that: a named Error is easier to build in JS
void Base64EncodeString(const v8::FunctionCallbackInfo<v8::Value>& info) {
  v8::Isolate* isolate = info.GetIsolate();
  if (info.Length() < 1 || !info[0]->IsString()) return;
  v8::Local<v8::String> text = info[0].As<v8::String>();
  if (!text->ContainsOnlyOneByte()) return;
  const std::vector<uint8_t> bytes = OneByteContents(isolate, text);
  ReturnOneByteString(info, Base64Encode(bytes.data(), bytes.size()),
                      "btoa: the encoded string is too long");
}

// base64Decode(string) -> string (each character is one byte)
// Returns nothing when invalid; the JS side throws InvalidCharacterError
void Base64DecodeString(const v8::FunctionCallbackInfo<v8::Value>& info) {
  v8::Isolate* isolate = info.GetIsolate();
  if (info.Length() < 1 || !info[0]->IsString()) return;
  v8::Local<v8::String> text = info[0].As<v8::String>();
  // A character above 0xFF is never in the Base64 alphabet, nor ASCII whitespace
  if (!text->ContainsOnlyOneByte()) return;
  const std::vector<uint8_t> bytes = OneByteContents(isolate, text);
  std::string decoded;
  if (!ForgivingBase64Decode(bytes.data(), bytes.size(), &decoded)) return;
  ReturnOneByteString(info, decoded, "atob: the decoded string is too long");
}

// ---------------------------------------------------------------------------
// structuredClone
// ---------------------------------------------------------------------------
//
// V8's ValueSerializer is written after HTML's structured clone algorithm (Chrome's postMessage
// and structuredClone use it): serialize to bytes, then deserialize, and you have a clone.
// Cycles, the same object appearing several times, Map / Set / typed arrays / Error are all
// handled by it; this only fills in the three things V8 leaves to the embedder:
//   1. What to throw when something "can't be cloned": the standard says DataCloneError (a
//      DOMException). DOMException is defined by the built-in script and built by the factory
//      it provides; without a factory, fall back to an Error whose name is DataCloneError
//   2. Which ordinary JS objects are really "platform objects". Wrappers of native objects,
//      structs, EventTarget and so on are ordinary objects to V8; without intercepting them,
//      they would be cloned into empty shells that lost their prototype and internal state,
//      without any error. Ask the built-in script (it knows these classes)
//   3. SharedArrayBuffer: not supported yet, throws DataCloneError
// and one thing for the platform objects the Web lets you clone (its [Serializable] classes, such
// as CryptoKey): the built-in script makes the copy when V8 meets the object, and the bytes only
// record which copy goes there; reading them back puts that copy in place. The copy is made in
// the same pass, so an object that appears twice is copied once, as V8 does for its own types

v8::Local<v8::Value> MakeDataCloneError(v8::Isolate* isolate, v8::Local<v8::Context> ctx,
                                        v8::Local<v8::String> message) {
  v8::Local<v8::Value> error = v8::Exception::Error(message);
  if (error->IsObject()) {
    (void)error.As<v8::Object>()->Set(ctx, Str(isolate, "name"), Str(isolate, "DataCloneError"));
  }
  return error;
}

class CloneDelegate : public v8::ValueSerializer::Delegate {
 public:
  CloneDelegate(v8::Isolate* isolate, v8::Local<v8::Context> ctx,
                v8::Local<v8::Value> is_platform_object, v8::Local<v8::Value> make_clone_error,
                v8::Local<v8::Value> clone_platform_object)
      : isolate_(isolate),
        ctx_(ctx),
        is_platform_object_(is_platform_object),
        make_clone_error_(make_clone_error),
        clone_platform_object_(clone_platform_object),
        object_prototype_(v8::Object::New(isolate)->GetPrototype()) {}

  void SetSerializer(v8::ValueSerializer* serializer) { serializer_ = serializer; }
  // The copies the built-in script made, in the order they were written
  const std::vector<v8::Global<v8::Object>>& copies() const { return copies_; }

  void ThrowDataCloneError(v8::Local<v8::String> message) override {
    // The factory is called inside its own TryCatch (if it throws, treat it as no factory), and the
    // throw must happen outside that scope: thrown inside, it would be caught and dropped along with it
    v8::Local<v8::Value> made;
    if (make_clone_error_->IsFunction()) {
      v8::TryCatch try_catch(isolate_);
      v8::Local<v8::Value> argv[] = {message};
      if (!make_clone_error_.As<v8::Function>()
               ->Call(ctx_, v8::Undefined(isolate_), 1, argv)
               .ToLocal(&made)) {
        made.Clear();
      }
    }
    isolate_->ThrowException(made.IsEmpty() ? MakeDataCloneError(isolate_, ctx_, message) : made);
  }

  // Have V8 ask IsHostObject for every ordinary object rather than only looking at internal fields
  // (our wrappers have no internal fields; see the wrapper section in Engine.cpp)
  bool HasCustomHostObject(v8::Isolate*) override { return true; }

  v8::Maybe<bool> IsHostObject(v8::Isolate* isolate, v8::Local<v8::Object> object) override {
    // Object literals and objects without a prototype are the vast majority; no need to ask JS
    v8::Local<v8::Value> prototype = object->GetPrototype();
    if (prototype->IsNull() || prototype->StrictEquals(object_prototype_)) {
      return v8::Just(false);
    }
    if (!is_platform_object_->IsFunction()) return v8::Just(false);
    v8::Local<v8::Value> argv[] = {object};
    v8::Local<v8::Value> answer;
    if (!is_platform_object_.As<v8::Function>()
             ->Call(ctx_, v8::Undefined(isolate), 1, argv)
             .ToLocal(&answer)) {
      return v8::Nothing<bool>();  // The JS that decides threw itself; the exception is already pending
    }
    return v8::Just(answer->BooleanValue(isolate));
  }

  // Objects IsHostObject says "yes" to end up here. The built-in script copies the ones the Web
  // lets you clone (it returns undefined for the rest); those are written as the copy's index.
  // The others throw DataCloneError. The error message names the class, in the same form as V8's
  // own (#<Object> could not be cloned.)
  v8::Maybe<bool> WriteHostObject(v8::Isolate* isolate, v8::Local<v8::Object> object) override {
    if (clone_platform_object_->IsFunction() && serializer_ != nullptr) {
      v8::Local<v8::Value> argv[] = {object};
      v8::Local<v8::Value> copy;
      if (!clone_platform_object_.As<v8::Function>()
               ->Call(ctx_, v8::Undefined(isolate), 1, argv)
               .ToLocal(&copy)) {
        return v8::Nothing<bool>();  // The script threw; the exception is already pending
      }
      if (copy->IsObject()) {
        serializer_->WriteUint32(static_cast<uint32_t>(copies_.size()));
        copies_.emplace_back(isolate, copy.As<v8::Object>());
        return v8::Just(true);
      }
    }
    std::string message = "#<" + ConstructorName(object) + "> could not be cloned.";
    ThrowDataCloneError(v8::String::NewFromUtf8(isolate, message.data(), v8::NewStringType::kNormal,
                                                static_cast<int>(message.size()))
                            .ToLocalChecked());
    return v8::Nothing<bool>();
  }

  v8::Maybe<uint32_t> GetSharedArrayBufferId(v8::Isolate* isolate,
                                             v8::Local<v8::SharedArrayBuffer>) override {
    ThrowDataCloneError(Str(isolate, "#<SharedArrayBuffer> could not be cloned."));
    return v8::Nothing<uint32_t>();
  }

 private:
  // object.constructor.name. Reading the property may run the user's getter; if it throws, treat
  // it as having no name.
  // Object::GetConstructorName isn't used: it first looks at how the object was created, and
  // wrappers are created by Object.create, so the name it gives depends on V8's internal fallback
  // order
  std::string ConstructorName(v8::Local<v8::Object> object) {
    v8::TryCatch try_catch(isolate_);
    v8::Local<v8::Value> constructor;
    if (object->Get(ctx_, Str(isolate_, "constructor")).ToLocal(&constructor) &&
        constructor->IsFunction()) {
      v8::Local<v8::Value> name = constructor.As<v8::Function>()->GetName();
      if (name->IsString() && name.As<v8::String>()->Length() > 0) {
        v8::String::Utf8Value utf8(isolate_, name);
        if (*utf8 != nullptr) return std::string(*utf8, utf8.length());
      }
    }
    if (try_catch.HasCaught()) try_catch.Reset();
    return "Object";
  }

  v8::Isolate* isolate_;
  v8::Local<v8::Context> ctx_;
  v8::Local<v8::Value> is_platform_object_;
  v8::Local<v8::Value> make_clone_error_;
  v8::Local<v8::Value> clone_platform_object_;
  v8::Local<v8::Value> object_prototype_;
  v8::ValueSerializer* serializer_ = nullptr;
  std::vector<v8::Global<v8::Object>> copies_;
};

// Reading the bytes back: a platform object written by WriteHostObject is the copy at that index
class CloneReader : public v8::ValueDeserializer::Delegate {
 public:
  explicit CloneReader(const std::vector<v8::Global<v8::Object>>& copies) : copies_(copies) {}
  void SetDeserializer(v8::ValueDeserializer* deserializer) { deserializer_ = deserializer; }

  v8::MaybeLocal<v8::Object> ReadHostObject(v8::Isolate* isolate) override {
    uint32_t index = 0;
    if (deserializer_ == nullptr || !deserializer_->ReadUint32(&index) || index >= copies_.size()) {
      isolate->ThrowException(
          MakeDataCloneError(isolate, isolate->GetCurrentContext(),
                             Str(isolate, "The value could not be cloned.")));
      return {};
    }
    return copies_[index].Get(isolate);
  }

 private:
  const std::vector<v8::Global<v8::Object>>& copies_;
  v8::ValueDeserializer* deserializer_ = nullptr;
};

struct FreeDeleter {
  void operator()(uint8_t* data) const { std::free(data); }
};

// structuredClone(value, isPlatformObject, makeCloneError, clonePlatformObject) -> the cloned value
//
// isPlatformObject is a predicate provided by the built-in script: (object) => boolean.
// makeCloneError is a factory provided by the built-in script: (message) => DataCloneError.
// clonePlatformObject is provided by the built-in script: (object) => a copy, or undefined when
// that platform object cannot be cloned.
// On failure the exception has already been thrown; just return
void StructuredClone(const v8::FunctionCallbackInfo<v8::Value>& info) {
  v8::Isolate* isolate = info.GetIsolate();
  v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
  if (info.Length() < 1) return;

  v8::Local<v8::Value> is_platform_object = v8::Undefined(isolate);
  if (info.Length() > 1) is_platform_object = info[1];
  v8::Local<v8::Value> make_clone_error = v8::Undefined(isolate);
  if (info.Length() > 2) make_clone_error = info[2];
  v8::Local<v8::Value> clone_platform_object = v8::Undefined(isolate);
  if (info.Length() > 3) clone_platform_object = info[3];
  CloneDelegate delegate(isolate, ctx, is_platform_object, make_clone_error, clone_platform_object);

  // The serialized memory was obtained by V8 with realloc (the delegate doesn't replace the
  // allocator), so it is returned with free
  std::unique_ptr<uint8_t, FreeDeleter> data;
  size_t size = 0;
  {
    v8::ValueSerializer serializer(isolate, &delegate);
    delegate.SetSerializer(&serializer);
    serializer.WriteHeader();
    bool written = false;
    if (!serializer.WriteValue(ctx, info[0]).To(&written)) return;  // The exception is already pending
    if (!written) {
      delegate.ThrowDataCloneError(Str(isolate, "The value could not be cloned."));
      return;
    }
    std::pair<uint8_t*, size_t> released = serializer.Release();
    data.reset(released.first);
    size = released.second;
  }

  // ArrayBuffer contents are written into these bytes (nothing is transferred); the delegate only
  // puts back the platform objects the built-in script copied
  CloneReader reader(delegate.copies());
  v8::ValueDeserializer deserializer(isolate, data.get(), size, &reader);
  reader.SetDeserializer(&deserializer);
  bool header = false;
  if (!deserializer.ReadHeader(ctx).To(&header)) return;
  if (!header) {
    delegate.ThrowDataCloneError(Str(isolate, "The value could not be cloned."));
    return;
  }
  v8::Local<v8::Value> copy;
  if (!deserializer.ReadValue(ctx).ToLocal(&copy)) return;
  info.GetReturnValue().Set(copy);
}

}  // namespace

void InstallWebGlobals(v8::Isolate* isolate, v8::Local<v8::Context> context,
                       v8::Local<v8::Object> bridge) {
  struct Entry {
    const char* name;
    v8::FunctionCallback fn;
  };
  const Entry entries[] = {
      {"utf8Encode", Utf8Encode},
      {"utf8EncodeInto", Utf8EncodeInto},
      {"utf8Decode", Utf8Decode},
      {"base64Encode", Base64EncodeString},
      {"base64Decode", Base64DecodeString},
      {"structuredClone", StructuredClone},
  };
  for (const Entry& e : entries) {
    v8::Local<v8::Function> fn = v8::Function::New(context, e.fn).ToLocalChecked();
    bridge->Set(context, Str(isolate, e.name), fn).Check();
  }
}

}  // namespace nacre
