#include "Engine.h"

// No compile macros are preset for V8 here: v8config.h derives V8_TARGET_ARCH_ARM64 and
// V8_TARGET_OS_IOS by itself, and V8_COMPRESS_POINTERS and V8_ENABLE_SANDBOX, which actually
// decide the object layout, are off in this prebuilt package and not defined by the embedder
// either, so the two sides match. Re-check these two macros whenever the V8 build changes: a
// mismatch gives mismatched object layouts and a crash.
#include <libplatform/libplatform.h>
#include <v8-array-buffer.h>
#include <v8-json.h>
#include <v8.h>

#include <algorithm>
#include <chrono>
#include <climits>
#include <cmath>
#include <cstring>
#include <cstdio>
#include <memory>
#include <mutex>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

#include "WebGlobals.h"

namespace nacre {

namespace {

// The longest one wakeup may hold the main thread. Past that, yield so the run loop gets a
// chance to commit the CA transaction (rendering) and respond to touches. A frame at 60fps is
// 16.7ms; this is about half of it.
constexpr double kTimerBudgetMs = 8.0;
// A single callback longer than this gets logged. Modeled on Chromium's Long Task (50ms): 8ms
// would be flooded by ordinary layout work, while 50ms fires essentially only on real jank.
// The runtime does not optimize for the app, but it should make this visible.
constexpr double kLongTaskMs = 50.0;

std::unique_ptr<v8::Platform> g_platform;
std::once_flag g_init_once;

v8::Local<v8::String> V8Str(v8::Isolate* isolate, const char* text) {
  return v8::String::NewFromUtf8(isolate, text).ToLocalChecked();
}

// Builds a V8 string from text handed over by native code. Past V8's string limit (about 540
// million characters on 64-bit) or longer than an int can count in bytes, it cannot be built and
// this returns false: the caller throws RangeError or rejects the Promise, the same as when
// TextDecoder decodes something too long. ToLocalChecked() would exit the process instead.
bool NativeText(v8::Isolate* isolate, const std::string& text, v8::Local<v8::String>* out) {
  if (text.size() > static_cast<size_t>(INT_MAX)) return false;
  return v8::String::NewFromUtf8(isolate, text.data(), v8::NewStringType::kNormal,
                                 static_cast<int>(text.size()))
      .ToLocal(out);
}

constexpr const char* kTextTooLong =
    "the text from the native side is too long for a JavaScript string";

// Short text such as names and descriptions. If it cannot be built, use an empty string rather
// than exiting the process; long text from native code goes through NativeText.
v8::Local<v8::String> Utf8(v8::Isolate* isolate, const std::string& text) {
  v8::Local<v8::String> out;
  if (!NativeText(isolate, text, &out)) return v8::String::Empty(isolate);
  return out;
}

// Only for values that cannot trigger user code: strings, numbers, BigInt, messages V8 produces.
std::string ToUtf8(v8::Isolate* isolate, v8::Local<v8::Value> value) {
  v8::String::Utf8Value utf8(isolate, value);
  if (*utf8 == nullptr) return "<unprintable>";
  return std::string(*utf8, utf8.length());
}

// Fallback string conversion. The conversion runs user code (toString, valueOf, Proxy traps)
// and may also throw TypeError because the value is a Symbol.
//
// Measured: the v8::String::Utf8Value constructor has its own TryCatch inside, so these
// exceptions are swallowed there and we get a null pointer, taking the <unprintable> branch.
// The TryCatch below therefore almost never fires; it stays in case V8 changes this behavior,
// because console.* must not throw into JS.
std::string SafeToString(v8::Isolate* isolate, v8::Local<v8::Value> value) {
  v8::TryCatch try_catch(isolate);
  v8::String::Utf8Value utf8(isolate, value);
  if (try_catch.HasCaught()) {
    try_catch.Reset();
    return "<throws on toString>";
  }
  if (*utf8 == nullptr) return "<unprintable>";
  return std::string(*utf8, utf8.length());
}

// ---- Arguments from JS to native: the engine reads the values directly and packs them into
// a byte sequence ----
//
// Arguments are not passed as JSON.stringify text in JS parsed back by the system parser. That
// path has two silent problems: the system parser strips one U+FEFF from the start of every
// string, and a lone surrogate makes the whole parse fail, so none of the call's arguments
// arrive.
//
// JS hands the values over as they are; this walks them and writes the format below, and the
// host builds its own objects from it (DecodeJSON in NacreConvert.mm recognizes the leading
// byte). Strings are copied as UTF-16 code units, with no encoding conversion.
//
//   A leading byte 0x01 (JSON text never starts with it; the host tells them apart by it)
//   z                      null
//   t / f                  true / false
//   d + 8 bytes            number (double, native byte order)
//   s + 4-byte length + code units   string (length is the number of code units, 2 bytes each)
//   a + 4-byte count + items         array
//   o + 4-byte count + (key + value)…   object; a key is an unmarked "4-byte length + code units"
//
// Values are handled the way JSON.stringify handles them, so behavior elsewhere does not change:
// undefined, functions and Symbols are null in an array and omitted from an object; NaN and
// infinities are null; -0 is 0. When an object or BigInt has a toJSON method its return value is
// used, as in JSON.stringify: it is called with the key (an empty string at the top level, the
// index as a string in an array), at most once per value, and members whose toJSON returns
// undefined are omitted. Two things cannot be written and throw TypeError: BigInt, and nesting
// too deep (most likely a cycle).
namespace {

const char kPackedMagic = '\x01';
const int kPackMaxDepth = 64;

void PackU32(std::string* out, uint32_t value) {
  out->append(reinterpret_cast<const char*>(&value), sizeof(value));
}

void PackUnits(v8::Isolate* isolate, v8::Local<v8::String> text, std::string* out) {
  const uint32_t length = static_cast<uint32_t>(text->Length());
  PackU32(out, length);
  if (length == 0) return;
  const size_t at = out->size();
  out->resize(at + static_cast<size_t>(length) * 2);
  // A std::string buffer is not guaranteed to be 2-byte aligned; write to an aligned place first,
  // then copy over
  std::vector<uint16_t> units(length);
  text->WriteV2(isolate, 0, length, units.data());
  memcpy(&(*out)[at], units.data(), static_cast<size_t>(length) * 2);
}

// JSON.stringify treats this value as "nothing": omitted from an object, written as null in an
// array
bool PackSkips(v8::Local<v8::Value> value) {
  return value->IsUndefined() || value->IsFunction() || value->IsSymbol();
}

// The first step of JSON.stringify serializing a value (SerializeJSONProperty): when the value
// is an object or BigInt with a toJSON method on itself or its prototype, replace it with the
// return value. It is called with the key: an empty string at the top level, the index as a
// string in an array, the member name in an object. Called only once; the return value's own
// toJSON is not consulted.
// Returns false when JS itself threw; the exception is pending in the engine
bool ApplyToJSON(v8::Isolate* isolate, v8::Local<v8::Context> ctx, v8::Local<v8::String> key,
                 v8::Local<v8::Value>* value) {
  if (!(*value)->IsObject() && !(*value)->IsBigInt()) return true;
  v8::Local<v8::Object> holder;
  if (!(*value)->ToObject(ctx).ToLocal(&holder)) return false;
  v8::Local<v8::Value> to_json;
  v8::Local<v8::String> name =
      v8::String::NewFromUtf8Literal(isolate, "toJSON", v8::NewStringType::kInternalized);
  if (!holder->Get(ctx, name).ToLocal(&to_json)) return false;
  if (!to_json->IsFunction()) return true;
  v8::Local<v8::Value> argv[] = {key};
  return to_json.As<v8::Function>()->Call(ctx, *value, 1, argv).ToLocal(value);
}

// Returns false when it cannot be written; error holds the reason
bool PackInto(v8::Isolate* isolate, v8::Local<v8::Context> ctx, v8::Local<v8::Value> value,
              std::string* out, int depth, std::string* error) {
  if (depth > kPackMaxDepth) {
    *error = "Cannot pass a value nested this deeply to native code (is it circular?)";
    return false;
  }
  if (value->IsNullOrUndefined() || value->IsFunction() || value->IsSymbol()) {
    out->push_back('z');
    return true;
  }
  if (value->IsBoolean()) {
    out->push_back(value.As<v8::Boolean>()->Value() ? 't' : 'f');
    return true;
  }
  if (value->IsNumber()) {
    double number = value.As<v8::Number>()->Value();
    if (!std::isfinite(number)) {
      out->push_back('z');
      return true;
    }
    if (number == 0) number = 0;   // -0 is written as 0
    out->push_back('d');
    out->append(reinterpret_cast<const char*>(&number), sizeof(number));
    return true;
  }
  if (value->IsString()) {
    out->push_back('s');
    PackUnits(isolate, value.As<v8::String>(), out);
    return true;
  }
  if (value->IsBigInt()) {
    *error = "Cannot pass a BigInt to native code";
    return false;
  }
  if (!value->IsObject()) {
    out->push_back('z');
    return true;
  }
  v8::HandleScope scope(isolate);
  v8::Local<v8::Object> object = value.As<v8::Object>();
  // Wrapper types (new Number(1), new String('x'), new Boolean(true)) use the value inside
  if (value->IsNumberObject() || value->IsStringObject() || value->IsBooleanObject()) {
    v8::Local<v8::Value> inner;
    if (value->IsNumberObject()) {
      inner = v8::Number::New(isolate, value.As<v8::NumberObject>()->ValueOf());
    } else if (value->IsStringObject()) {
      inner = value.As<v8::StringObject>()->ValueOf();
    } else {
      inner = v8::Boolean::New(isolate, value.As<v8::BooleanObject>()->ValueOf());
    }
    return PackInto(isolate, ctx, inner, out, depth + 1, error);
  }
  if (value->IsArray()) {
    v8::Local<v8::Array> array = value.As<v8::Array>();
    const uint32_t count = array->Length();
    out->push_back('a');
    PackU32(out, count);
    for (uint32_t i = 0; i < count; i++) {
      v8::HandleScope item_scope(isolate);
      v8::Local<v8::Value> item;
      if (!array->Get(ctx, i).ToLocal(&item)) return false;
      v8::Local<v8::String> index;
      if (!v8::Integer::NewFromUnsigned(isolate, i)->ToString(ctx).ToLocal(&index)) return false;
      if (!ApplyToJSON(isolate, ctx, index, &item)) return false;
      if (!PackInto(isolate, ctx, item, out, depth + 1, error)) return false;
    }
    return true;
  }
  v8::Local<v8::Array> keys;
  if (!object->GetOwnPropertyNames(ctx).ToLocal(&keys)) return false;
  const uint32_t key_count = keys->Length();
  out->push_back('o');
  const size_t count_at = out->size();
  PackU32(out, 0);   // Count placeholder; known only after skipping undefined members
  uint32_t written = 0;
  for (uint32_t i = 0; i < key_count; i++) {
    v8::HandleScope member_scope(isolate);
    v8::Local<v8::Value> key, item;
    if (!keys->Get(ctx, i).ToLocal(&key)) return false;
    if (!object->Get(ctx, key).ToLocal(&item)) return false;
    v8::Local<v8::String> key_text;
    if (!key->ToString(ctx).ToLocal(&key_text)) return false;
    // Call toJSON first, then decide whether to skip: members whose toJSON returns undefined are omitted
    if (!ApplyToJSON(isolate, ctx, key_text, &item)) return false;
    if (PackSkips(item)) continue;
    PackUnits(isolate, key_text, out);
    if (!PackInto(isolate, ctx, item, out, depth + 1, error)) return false;
    written++;
  }
  memcpy(&(*out)[count_at], &written, sizeof(written));
  return true;
}

// Packs one JS value. When it cannot be written, throws TypeError in the engine and returns
// false; the caller just returns
bool PackArg(v8::Isolate* isolate, v8::Local<v8::Value> value, std::string* out) {
  v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
  out->clear();
  out->push_back(kPackedMagic);
  std::string error = "Cannot pass this value to native code";
  {
    v8::TryCatch try_catch(isolate);
    if (ApplyToJSON(isolate, ctx, v8::String::Empty(isolate), &value) &&
        PackInto(isolate, ctx, value, out, 0, &error)) {
      return true;
    }
    if (try_catch.HasCaught()) {
      try_catch.ReThrow();   // JS itself threw while reading a property or in toJSON; rethrow it as is
      return false;
    }
  }
  // What the packer itself cannot write (BigInt, nesting too deep). Throw only after the TryCatch
  // above goes out of scope: thrown inside it, it would be caught and cleared along with it on
  // scope exit, and JS would receive nothing
  isolate->ThrowException(v8::Exception::TypeError(
      v8::String::NewFromUtf8(isolate, error.c_str()).ToLocalChecked()));
  return false;
}

}  // namespace

std::string FormatNumber(v8::Isolate* isolate, v8::Local<v8::Value> value) {
  double number = value.As<v8::Number>()->Value();
  // ECMAScript's String(-0) is "0", but telling 0 and -0 apart is more useful when printing
  if (number == 0 && std::signbit(number)) return "-0";
  return ToUtf8(isolate, value);
}

}  // namespace

struct Engine::Impl {
  EngineHost host;
  std::unique_ptr<v8::ArrayBuffer::Allocator> allocator;
  v8::Isolate* isolate = nullptr;
  v8::Global<v8::Context> context;

  // Promises already rejected but without a handler yet.
  // Valid only within "this microtask checkpoint": every FlushRejections clears it,
  // so the strong references here do not pin promises on the heap for long.
  struct PendingRejection {
    v8::Global<v8::Promise> promise;
    v8::Global<v8::Value> value;
  };
  std::vector<PendingRejection> pending_rejections;
  // Settling of unhandled rejections is already queued on the host; don't queue it again
  bool rejection_flush_scheduled = false;
  // Promises already reported with unhandledrejection and still without a handler. HTML's
  // "outstanding rejected promises weak set": the handles are weak, so a promise nobody can reach
  // any more is collected and drops out on its own (its slot becomes empty and is pruned).
  std::vector<v8::Global<v8::Promise>> outstanding_rejections;
  // Promises from outstanding_rejections that got a handler: rejectionhandled is fired for them in
  // a queued task, never on the spot. Strong until that task runs.
  std::vector<v8::Global<v8::Promise>> handled_rejections;
  bool handled_flush_scheduled = false;

  // ---- Timers ----
  // One min-heap + one wakeup source, the structure of Chromium's MessagePump.
  // Not "one system timer per timer", because then the order of timers due at the same time is
  // undefined, and the HTML spec requires running them in registration order.
  struct TimerEntry {
    int id = 0;
    double due_ms = 0;       // When it is due (monotonic clock)
    double interval_ms = 0;  // Repeat interval. **0 is a valid interval** and does not mean "no repeat"
    // Whether it repeats is recorded separately, not judged by interval_ms > 0: that cannot tell
    // setInterval(fn, 0) from a one-shot timer, so the callback would run once and be gone without
    // an error. Measured: it ran only once in 300 ms, while setInterval(fn, 16) for comparison ran
    // 18 times.
    bool repeats = false;
    uint64_t seq = 0;        // Insertion order; breaks ties between timers due at the same time
    v8::Global<v8::Function> callback;
  };
  // The comparator is for std::*_heap, which wants the opposite of "largest first", so it is
  // written reversed
  struct LaterFirst {
    bool operator()(const TimerEntry& a, const TimerEntry& b) const {
      if (a.due_ms != b.due_ms) return a.due_ms > b.due_ms;
      return a.seq > b.seq;
    }
  };
  std::vector<TimerEntry> timers;  // Min-heap; the top is the earliest due
  uint64_t next_timer_seq = 0;
  int next_timer_id = 1;
  double scheduled_wakeup_at = -1;  // The wakeup time already arranged with the host; -1 means none
  // FireDueTimers is running. Timers newly registered from callbacks during it must not reset the
  // wakeup source right away: that would reset the dispatch_source from inside its own handler,
  // which was measured to lose this arrangement. Schedule once at the end of FireDueTimers instead.
  bool firing_timers = false;
  // The id of the timer currently running, and whether it was cleared in its own callback.
  // Calling clearInterval(itself) inside a setInterval callback is the most common pattern, and at
  // that moment the entry has already been popped off the heap: searching timers won't find it, the
  // cancellation would be silently dropped, and after the callback returns it would be pushed back
  // onto the heap, so it would never stop.
  int firing_timer_id = 0;
  bool firing_timer_cancelled = false;

  // Monotonic clock in milliseconds. iOS's CACurrentMediaTime can't be used: this layer does not
  // depend on iOS.
  static double NowMs() {
    using namespace std::chrono;
    return duration<double, std::milli>(steady_clock::now().time_since_epoch()).count();
  }

  // Wall clock in Unix milliseconds. Only for performance.timeOrigin: it changes when the user
  // changes the time or NTP corrects it, so it can't be used for time differences
  static double WallMs() {
    using namespace std::chrono;
    return duration<double, std::milli>(system_clock::now().time_since_epoch()).count();
  }

  // The zero point of performance.now(): the moment the engine was created. Both clocks are
  // recorded once: the monotonic one for differences in now(), the wall clock for timeOrigin
  const double origin_mono_ms = NowMs();
  const double origin_wall_ms = WallMs();

  // Re-arrange the wakeup with the host according to the heap top. Cancel it when the heap is empty.
  void ScheduleNextWakeup() {
    if (!host.schedule_wakeup || firing_timers) return;
    // Skip cancelled ones (their callback was Reset); they are leftovers of lazy deletion
    while (!timers.empty() && timers.front().callback.IsEmpty()) {
      std::pop_heap(timers.begin(), timers.end(), LaterFirst{});
      timers.pop_back();
    }
    if (timers.empty()) {
      if (scheduled_wakeup_at >= 0) {
        scheduled_wakeup_at = -1;
        host.schedule_wakeup(-1);
      }
      return;
    }
    const double due = timers.front().due_ms;
    if (scheduled_wakeup_at >= 0 && std::abs(scheduled_wakeup_at - due) < 0.5) return;
    scheduled_wakeup_at = due;
    host.schedule_wakeup(std::max(0.0, due - NowMs()));
  }

  // Unhandled rejections are settled at the end of the host queue instead of on the spot.
  // That way a handler added by setTimeout(() => p.catch(...), 0) is in time to suppress the
  // report, matching Chromium. The cost is that reports are delayed when the queue is busy.
  // Takes the resolver of a pending call. Not finding one means it was already settled or cancelled.
  v8::Local<v8::Promise::Resolver> TakePending(int call_id) {
    auto it = pending_calls.find(call_id);
    if (it == pending_calls.end()) return {};
    v8::Local<v8::Promise::Resolver> r = it->second.Get(isolate);
    pending_calls.erase(it);
    return r;
  }
  // Wrap-up after settling. This is not on any JS call stack, and kAuto does not drain microtasks
  // automatically; without running them once explicitly, code after await would not continue until
  // the next time JS runs.
  void AfterSettle() {
    isolate->PerformMicrotaskCheckpoint();
    ScheduleRejectionFlush();
  }

  int AddTimer(v8::Local<v8::Function> callback, double delay_ms, bool repeats);
  void RemoveTimer(int id);

  void ScheduleRejectionFlush() {
    if (!host.post_task) {  // The host provides no queue; fall back to settling on the spot
      FlushRejections();
      FlushHandledRejections();
      return;
    }
    ScheduleHandledFlush();
    if (pending_rejections.empty() || rejection_flush_scheduled) return;
    rejection_flush_scheduled = true;
    host.post_task([this] {
      rejection_flush_scheduled = false;
      FlushRejections();
    });
  }

  // Safe to call from inside V8's callbacks: it only posts a task, and runs no JS.
  void ScheduleHandledFlush() {
    if (handled_rejections.empty() || handled_flush_scheduled || !host.post_task) return;
    handled_flush_scheduled = true;
    host.post_task([this] {
      handled_flush_scheduled = false;
      FlushHandledRejections();
      // A listener may have rejected or handled other promises; this task is a JS entry point like
      // any other, so settle those too.
      ScheduleRejectionFlush();
    });
  }

  // The event entry point registered by the built-in script, used to deliver events to application.
  // Signature is (type, payload) -> boolean; false means JS called preventDefault
  v8::Global<v8::Function> event_sink;
  // Reentrancy guard: when an error handler itself throws, don't dispatch recursively
  bool dispatching_error = false;

  // Calls made by JS that wait for a native answer. id -> that call's Promise
  std::unordered_map<int, v8::Global<v8::Promise::Resolver>> pending_calls;
  int next_call_id = 1;

  // ---- JS wrappers of native objects ----
  // V8 internal fields are not used: they would require creating objects without going through
  // the JS constructor, so EventTarget's listener table could not be initialized. Instead, each
  // wrapper gets a handle id, and the C++ side looks up the native pointer by id.
  // The object shared among the parts of the built-in script. It exists only while loading and is
  // released afterwards
  v8::Global<v8::Object> builtin_ctx;
  v8::Global<v8::Function> wrapper_factory;  // From built-in JS: (className, id) -> wrapper
  v8::Global<v8::Function> block_sink;         // From built-in JS: (id, argsJSON) -> calls the registered block
  v8::Global<v8::Function> object_event_sink;  // From built-in JS: (wrapper, type) -> void
  v8::Global<v8::Function> error_factory;      // From built-in JS: (name, message, detail) -> error object
  std::unordered_map<int, void*> handle_to_ptr;
  std::unordered_map<void*, int> ptr_to_handle;
  std::unordered_map<int, v8::Global<v8::Object>> wrappers;  // weak
  int next_handle = 1;

  // Identity information passed to the weak callback
  struct HandleKey {
    Impl* impl;
    int handle;
  };

  static Impl* From(v8::Isolate* isolate) {
    return static_cast<Impl*>(isolate->GetData(0));
  }

  // ---------- console formatting ----------
  // Contract: Format and everything it calls never throw into JS.
  // Layer one dispatches by type and runs no user code at all; layer two sends objects through
  // JSON.stringify; layer three is the fallback string conversion, with exceptions contained there.

  std::string Format(v8::Local<v8::Context> ctx, v8::Local<v8::Value> value) {
    if (value->IsNullOrUndefined()) return value->IsNull() ? "null" : "undefined";
    if (value->IsString()) return ToUtf8(isolate, value);  // Top-level strings get no quotes
    if (value->IsBoolean()) return value->IsTrue() ? "true" : "false";
    if (value->IsNumber()) return FormatNumber(isolate, value);
    if (value->IsBigInt()) return ToUtf8(isolate, value) + "n";
    if (value->IsSymbol()) return FormatSymbol(value.As<v8::Symbol>());
    if (value->IsFunction()) return FormatFunction(value.As<v8::Function>());
    if (value->IsNativeError()) return FormatError(ctx, value.As<v8::Object>());

    if (value->IsObject()) {
      v8::TryCatch try_catch(isolate);
      v8::Local<v8::String> json;
      if (v8::JSON::Stringify(ctx, value).ToLocal(&json) && !json->IsUndefined()) {
        return ToUtf8(isolate, json);
      }
      // Circular references and throwing getters or toJSON all end up here
      try_catch.Reset();
    }

    return SafeToString(isolate, value);
  }

  std::string FormatSymbol(v8::Local<v8::Symbol> symbol) {
    v8::Local<v8::Value> description = symbol->Description(isolate);
    if (!description->IsString()) return "Symbol()";
    return "Symbol(" + ToUtf8(isolate, description) + ")";
  }

  std::string FormatFunction(v8::Local<v8::Function> function) {
    v8::Local<v8::Value> name = function->GetName();  // Reads a slot; runs no user code
    std::string text = name->IsString() ? ToUtf8(isolate, name) : "";
    if (text.empty()) return "[Function (anonymous)]";
    return "[Function: " + text + "]";
  }

  std::string FormatError(v8::Local<v8::Context> ctx, v8::Local<v8::Object> error) {
    // stack may have been replaced with a throwing getter
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::Value> stack;
    if (error->Get(ctx, V8Str(isolate, "stack")).ToLocal(&stack) && stack->IsString()) {
      return ToUtf8(isolate, stack);
    }
    try_catch.Reset();
    return SafeToString(isolate, error);  // Fall back to Error.prototype.toString
  }

  static void ConsoleCallback(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::HandleScope scope(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();

    std::string message;
    {
      // Last safeguard: whatever happens during formatting, console.* never throws into JS.
      // The runtime does not use TerminateExecution, so this does not swallow termination exceptions.
      v8::TryCatch try_catch(isolate);
      for (int i = 0; i < info.Length(); i++) {
        if (i > 0) message += ' ';
        message += self->Format(ctx, info[i]);
      }
      if (try_catch.HasCaught()) try_catch.Reset();
    }
    auto level = static_cast<LogLevel>(info.Data().As<v8::Int32>()->Value());
    if (self->host.log) self->host.log(level, message);
  }

  // ---------- Native data bridge ----------
  // The built-in script (nacre:internal/nacre.js) gets native data through it and deletes this
  // object when done. It holds only the minimum getters; the shape of the upper-layer API is
  // defined entirely in JS.

  static void NativeInfoJSON(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    std::string json = self->host.app_info_json ? self->host.app_info_json() : "{}";
    info.GetReturnValue().Set(Utf8(isolate, json));
  }

  static void NativeEnvironmentJSON(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    std::string json =
        self->host.app_environment_json ? self->host.app_environment_json() : "{}";
    info.GetReturnValue().Set(Utf8(isolate, json));
  }

  // JS calls -> a Promise is returned at once -> the host runs it on the main thread -> SettleBool
  // settles it when done
  static void NativeOpenURL(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();

    v8::Local<v8::Promise::Resolver> resolver;
    if (!v8::Promise::Resolver::New(ctx).ToLocal(&resolver)) return;
    info.GetReturnValue().Set(resolver->GetPromise());

    if (!self->host.open_url) {
      (void)resolver->Resolve(ctx, v8::Boolean::New(isolate, false));
      return;
    }
    std::string url =
        info.Length() > 0 ? SafeToString(isolate, info[0]) : std::string();
    int id = self->next_call_id++;
    self->pending_calls[id].Reset(isolate, resolver);
    self->host.open_url(url, id);
  }

  static void NativeSetIdleTimerDisabled(const v8::FunctionCallbackInfo<v8::Value>& info) {
    Impl* self = From(info.GetIsolate());
    if (self->host.set_idle_timer_disabled && info.Length() > 0) {
      self->host.set_idle_timer_disabled(info[0]->BooleanValue(info.GetIsolate()));
    }
  }

  static void NativeSetEventSink(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    if (info.Length() > 0 && info[0]->IsFunction()) {
      self->event_sink.Reset(isolate, info[0].As<v8::Function>());
    }
  }

  // Delivers an event to application in JS. Returns true when JS called preventDefault, and the
  // caller should skip the default action (for error events, that means not printing the default
  // log). The isolate, handle scope and context must already be entered.
  bool DispatchToJS(v8::Local<v8::Context> ctx, const char* type,
                    v8::Local<v8::Value> payload) {
    if (event_sink.IsEmpty()) return false;
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::Value> argv[] = {V8Str(isolate, type), payload};
    v8::Local<v8::Value> result;
    if (!event_sink.Get(isolate)->Call(ctx, ctx->Global(), 2, argv).ToLocal(&result)) {
      // If dispatching itself fails, treat it as unhandled and fall back to the default log, so the
      // error is not silently swallowed
      try_catch.Reset();
      return false;
    }
    return result->IsFalse();
  }

  // Called when a wrapper is collected by GC. Cleans up only on the C++ side and doesn't touch JS.
  static void WrapperCollected(const v8::WeakCallbackInfo<HandleKey>& info) {
    HandleKey* key = info.GetParameter();
    key->impl->ReleaseHandle(key->handle);
    delete key;
  }

  void ReleaseHandle(int handle) {
    auto it = handle_to_ptr.find(handle);
    if (it == handle_to_ptr.end()) return;
    void* ptr = it->second;
    ptr_to_handle.erase(ptr);
    handle_to_ptr.erase(it);
    wrappers.erase(handle);
    if (host.release_native) host.release_native(ptr);
  }

  // Gets or creates the JS wrapper of a native object. The same native pointer always returns the
  // same JS object, so that === and custom properties attached to the wrapper hold.
  // Whether this native object has a live wrapper right now. Ask before dispatching an event: if
  // not, WrapNative would create a new one, and the listeners on the old wrapper are gone with it
  bool HasWrapper(void* ptr) {
    auto existing = ptr_to_handle.find(ptr);
    return existing != ptr_to_handle.end() &&
           wrappers.find(existing->second) != wrappers.end();
  }

  v8::Local<v8::Object> WrapNative(v8::Local<v8::Context> ctx,
                                   const NativeObjectRef& ref) {
    if (ref.ptr == nullptr || wrapper_factory.IsEmpty()) return {};

    auto existing = ptr_to_handle.find(ref.ptr);
    if (existing != ptr_to_handle.end()) {
      auto w = wrappers.find(existing->second);
      if (w != wrappers.end()) return w->second.Get(isolate);
    }

    int handle = next_handle++;
    if (host.retain_native) host.retain_native(ref.ptr);

    v8::TryCatch try_catch(isolate);
    v8::Local<v8::Value> argv[] = {Utf8(isolate, ref.class_name),
                                   v8::Integer::New(isolate, handle)};
    v8::Local<v8::Value> result;
    if (!wrapper_factory.Get(isolate)
             ->Call(ctx, ctx->Global(), 2, argv)
             .ToLocal(&result) ||
        !result->IsObject()) {
      try_catch.Reset();
      if (host.release_native) host.release_native(ref.ptr);
      return {};
    }

    v8::Local<v8::Object> wrapper = result.As<v8::Object>();
    handle_to_ptr[handle] = ref.ptr;
    ptr_to_handle[ref.ptr] = handle;
    auto& global = wrappers[handle];
    global.Reset(isolate, wrapper);
    global.SetWeak(new HandleKey{this, handle}, WrapperCollected,
                   v8::WeakCallbackType::kParameter);
    return wrapper;
  }

  void* PtrForHandle(const v8::FunctionCallbackInfo<v8::Value>& info, int index) {
    if (info.Length() <= index || !info[index]->IsInt32()) return nullptr;
    auto it = handle_to_ptr.find(info[index].As<v8::Int32>()->Value());
    return it == handle_to_ptr.end() ? nullptr : it->second;
  }

  // The "which class to construct" argument when sending an event: an empty string passes
  // undefined (a plain Event)
  v8::Local<v8::Value> EventClassArg(v8::Isolate* isolate, const std::string& event_class) {
    if (event_class.empty()) return v8::Undefined(isolate);
    return Utf8(isolate, event_class);
  }

  static void NativeSetErrorFactory(const v8::FunctionCallbackInfo<v8::Value>& info) {
    Impl* self = From(info.GetIsolate());
    if (info.Length() > 0 && info[0]->IsFunction()) {
      self->error_factory.Reset(info.GetIsolate(), info[0].As<v8::Function>());
    }
  }

  // Creates an error via the built-in script's factory. When the factory isn't installed yet (or
  // throws itself), fall back to the plainest approach: TypeError stays TypeError, anything else
  // is Error with a name
  v8::Local<v8::Value> MakeError(v8::Isolate* isolate, v8::Local<v8::Context> ctx,
                                 const std::string& name, const std::string& message,
                                 v8::Local<v8::Value> detail) {
    if (!error_factory.IsEmpty()) {
      v8::TryCatch try_catch(isolate);
      v8::Local<v8::Value> args[] = {Utf8(isolate, name), Utf8(isolate, message), detail};
      v8::Local<v8::Value> made;
      if (error_factory.Get(isolate)->Call(ctx, v8::Undefined(isolate), 3, args).ToLocal(&made)) {
        return made;
      }
    }
    if (name == "TypeError") return v8::Exception::TypeError(Utf8(isolate, message));
    if (name == "RangeError") return v8::Exception::RangeError(Utf8(isolate, message));
    v8::Local<v8::Value> error = v8::Exception::Error(Utf8(isolate, message));
    if (error->IsObject() && !name.empty()) {
      error.As<v8::Object>()->Set(ctx, Utf8(isolate, "name"), Utf8(isolate, name)).Check();
    }
    return error;
  }

  static void NativeSetWrapperFactory(const v8::FunctionCallbackInfo<v8::Value>& info) {
    Impl* self = From(info.GetIsolate());
    if (info.Length() > 0 && info[0]->IsFunction()) {
      self->wrapper_factory.Reset(info.GetIsolate(), info[0].As<v8::Function>());
    }
  }

  static void NativeScenes(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    std::vector<NativeObjectRef> refs =
        self->host.app_scenes ? self->host.app_scenes() : std::vector<NativeObjectRef>{};
    v8::Local<v8::Array> list = v8::Array::New(isolate, static_cast<int>(refs.size()));
    uint32_t index = 0;
    for (const NativeObjectRef& ref : refs) {
      v8::Local<v8::Object> wrapper = self->WrapNative(ctx, ref);
      if (wrapper.IsEmpty()) continue;
      list->Set(ctx, index++, wrapper).Check();
    }
    info.GetReturnValue().Set(list);
  }

  // JS caught an exception itself, but it should count as "uncaught": exceptions thrown by
  // EventTarget listeners are caught by dispatchEvent (one listener must not interrupt the rest),
  // then handed back here and reported as uncaught exceptions. Chrome does the same: listener
  // exceptions go to window.onerror
  static void NativeReportError(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    v8::Local<v8::Value> exception =
        info.Length() > 0 ? info[0] : v8::Undefined(isolate).As<v8::Value>();
    // Where the error happened and its text: an Error object carries the location where it was created
    v8::Local<v8::Message> message = v8::Exception::CreateMessage(isolate, exception);
    v8::Local<v8::Value> stack;
    if (exception->IsObject()) {
      v8::TryCatch try_catch(isolate);
      if (!exception.As<v8::Object>()->Get(ctx, V8Str(isolate, "stack")).ToLocal(&stack)) {
        try_catch.Reset();
        stack = v8::Local<v8::Value>();
      }
    }
    self->ReportValue(ctx, exception, message, stack);
  }

  static void NativeSetBlockSink(const v8::FunctionCallbackInfo<v8::Value>& info) {
    Impl* self = From(info.GetIsolate());
    if (info.Length() > 0 && info[0]->IsFunction()) {
      self->block_sink.Reset(info.GetIsolate(), info[0].As<v8::Function>());
    }
  }

  static void NativeSetObjectEventSink(const v8::FunctionCallbackInfo<v8::Value>& info) {
    Impl* self = From(info.GetIsolate());
    if (info.Length() > 0 && info[0]->IsFunction()) {
      self->object_event_sink.Reset(info.GetIsolate(), info[0].As<v8::Function>());
    }
  }

  // Generic property read: (handle, name) -> JSON text, parsed on the JS side
  static void NativeGetProperty(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    void* ptr = self->PtrForHandle(info, 0);
    std::string name = info.Length() > 1 ? SafeToString(isolate, info[1]) : std::string();
    std::string json = (ptr && self->host.read_property)
                           ? self->host.read_property(ptr, name)
                           : std::string("null");
    v8::Local<v8::String> text;
    if (!NativeText(isolate, json, &text)) {
      isolate->ThrowException(v8::Exception::RangeError(V8Str(isolate, kTextTooLong)));
      return;
    }
    info.GetReturnValue().Set(text);
  }

  // Generic property write: (handle, name, jsonValue)
  static void NativeSetProperty(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.write_property || info.Length() < 3) return;
    std::string packed;
    if (!PackArg(isolate, info[2], &packed)) return;
    std::string error;
    std::string warning;
    self->host.write_property(ptr, SafeToString(isolate, info[1]),
                              packed, &error, &warning);
    if (Rejected(isolate, error)) return;
    // Not written, but not an error: hand the message back and JS prints a warning. Normally
    // returns undefined
    if (!warning.empty()) info.GetReturnValue().Set(Utf8(isolate, warning));
  }

  // The property value is itself a native object: (handle, name) -> wrapper or null
  static void NativeGetObjectProperty(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.read_object_property) return;
    NativeObjectRef ref =
        self->host.read_object_property(ptr, SafeToString(isolate, info[1]));
    v8::Local<v8::Object> wrapper = self->WrapNative(ctx, ref);
    if (!wrapper.IsEmpty()) info.GetReturnValue().Set(wrapper);
  }

  // Binds an existing JS object to a native pointer.
  // The opposite direction of WrapNative: there the native object exists first and the JS wrapper
  // is created later; here the JS object exists first (this in the constructor) and the native
  // object is created later.
  int BindWrapper(v8::Local<v8::Object> wrapper, void* ptr) {
    int handle = next_handle++;
    if (host.retain_native) host.retain_native(ptr);
    handle_to_ptr[handle] = ptr;
    ptr_to_handle[ptr] = handle;
    auto& global = wrappers[handle];
    global.Reset(isolate, wrapper);
    global.SetWeak(new HandleKey{this, handle}, WrapperCollected,
                   v8::WeakCallbackType::kParameter);
    return handle;
  }

  // JS constructs a native object: (className, [handle...], thisObject) -> handle
  // Array of handles -> array of pointers. Positions that aren't integers or can't be found are
  // left as nullptr, so object and non-object arguments line up by the same indices.
  std::vector<void*> HandlesToPtrs(v8::Local<v8::Context> ctx,
                                   v8::Local<v8::Value> value) {
    std::vector<void*> ptrs;
    if (!value->IsArray()) return ptrs;
    v8::Local<v8::Array> list = value.As<v8::Array>();
    for (uint32_t i = 0; i < list->Length(); i++) {
      v8::Local<v8::Value> item;
      if (!list->Get(ctx, i).ToLocal(&item) || !item->IsInt32()) {
        ptrs.push_back(nullptr);
        continue;
      }
      auto it = handle_to_ptr.find(item.As<v8::Int32>()->Value());
      ptrs.push_back(it == handle_to_ptr.end() ? nullptr : it->second);
    }
    return ptrs;
  }

  static void NativeConstruct(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    // (className, argsJSON, handles, wrapper)
    if (info.Length() < 4 || !info[3]->IsObject() || !self->host.construct_native) return;
    std::string packed;
    if (!PackArg(isolate, info[1], &packed)) return;

    std::vector<void*> args = self->HandlesToPtrs(ctx, info[2]);

    std::string error;
    NativeObjectRef ref = self->host.construct_native(
        SafeToString(isolate, info[0]), packed, args, &error);
    if (Rejected(isolate, error)) return;
    if (ref.ptr == nullptr) return;
    info.GetReturnValue().Set(self->BindWrapper(info[3].As<v8::Object>(), ref.ptr));
  }

  // Writes a property whose value is a native object: (handle, name, valueHandle). valueHandle 0
  // means null
  // Writable native-object array properties. The only difference from writing a single object is
  // "one handle" becoming "a list of handles", so this reuses HandlesToPtrs, the same path as
  // array arguments of methods.
  static void NativeSetObjectArrayProperty(
      const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.write_object_array_property || info.Length() < 3) return;
    std::string error;
    self->host.write_object_array_property(
        ptr, SafeToString(isolate, info[1]), self->HandlesToPtrs(ctx, info[2]), &error);
    Rejected(isolate, error);
  }

  static void NativeSetObjectProperty(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.write_object_property || info.Length() < 3) return;
    void* value = self->PtrForHandle(info, 2);
    std::string error;
    self->host.write_object_property(ptr, SafeToString(isolate, info[1]), value, &error);
    Rejected(isolate, error);
  }

  // Class methods with arguments that return a native object
  // The host rejected this write or call: no such property, or the value is not accepted. Throws
  // TypeError by default; a wrong value for a Web IDL enum argument is also a TypeError. Messages
  // starting with kNamedErrorMarker are built with the name in the marker (RangeError,
  // DOMException...)
  static bool Rejected(v8::Isolate* isolate, const std::string& error) {
    if (error.empty()) return false;
    if (error[0] == kNamedErrorMarker) {
      const size_t end = error.find(kNamedErrorMarker, 1);
      if (end != std::string::npos) {
        v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
        isolate->ThrowException(From(isolate)->MakeError(
            isolate, ctx, error.substr(1, end - 1), error.substr(end + 1), v8::Undefined(isolate)));
        return true;
      }
    }
    isolate->ThrowException(v8::Exception::TypeError(Utf8(isolate, error)));
    return true;
  }

  // Reads a native object's content asynchronously; returns a Promise
  static void NativeReadObjectAsync(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.read_object_async || info.Length() < 2) return;
    v8::Local<v8::Promise::Resolver> resolver;
    if (!v8::Promise::Resolver::New(ctx).ToLocal(&resolver)) return;
    const int call_id = self->next_call_id++;
    self->pending_calls[call_id].Reset(isolate, resolver);
    self->host.read_object_async(ptr, SafeToString(isolate, info[1]), call_id);
    info.GetReturnValue().Set(resolver->GetPromise());
  }

  // new Blob(parts, { type }). parts contains only ArrayBuffer / TypedArray: string parts were
  // already encoded to UTF-8 bytes by 23-fetch.js. Bytes are passed per part by pointer to avoid
  // an extra copy. Any other value means the built-in script is wrong: nothing is built and JS
  // throws TypeError
  static void NativeCreateBlob(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.create_blob || info.Length() < 3 || !info[0]->IsArray()) return;

    v8::Local<v8::Array> parts = info[0].As<v8::Array>();
    const uint32_t count = parts->Length();
    std::vector<std::pair<const void*, size_t>> bytes(count, {nullptr, 0});
    for (uint32_t i = 0; i < count; i++) {
      v8::Local<v8::Value> item;
      if (!parts->Get(ctx, i).ToLocal(&item)) return;
      if (item->IsArrayBufferView()) {
        v8::Local<v8::ArrayBufferView> view = item.As<v8::ArrayBufferView>();
        std::shared_ptr<v8::BackingStore> store = view->Buffer()->GetBackingStore();
        bytes[i] = {static_cast<const uint8_t*>(store->Data()) + view->ByteOffset(),
                    view->ByteLength()};
      } else if (item->IsArrayBuffer()) {
        std::shared_ptr<v8::BackingStore> store =
            item.As<v8::ArrayBuffer>()->GetBackingStore();
        bytes[i] = {store->Data(), store->ByteLength()};
      } else {
        return;
      }
    }
    std::string error;
    NativeObjectRef ref = self->host.create_blob(bytes, SafeToString(isolate, info[1]), &error);
    if (Rejected(isolate, error)) return;
    if (ref.ptr == nullptr || !info[2]->IsObject()) return;
    // The third argument is the Blob JS is constructing (this). Bind **it** as the wrapper of this
    // native object and return the handle, the same approach as construct.
    //
    // Creating a separate wrapper with WrapNative and returning it does not work: JS only copies the
    // handle's number from it. Nobody holds that wrapper, and when GC collects it, ReleaseHandle
    // frees the handle together with the native data while the user's Blob is still alive: size
    // reads null.
    info.GetReturnValue().Set(self->BindWrapper(info[2].As<v8::Object>(), ref.ptr));
  }

  // The three entry points of fetch. The real work is on the host side; this only passes arguments.
  static void NativeFetchStart(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.fetch_start || info.Length() < 2) return;

    v8::Local<v8::Promise::Resolver> resolver;
    if (!v8::Promise::Resolver::New(ctx).ToLocal(&resolver)) return;
    const int call_id = self->next_call_id++;
    self->pending_calls[call_id].Reset(isolate, resolver);

    // The third argument is the handle of the request body Blob; 0 without a body (lookup fails,
    // giving a null pointer)
    const int request_id = self->host.fetch_start(
        SafeToString(isolate, info[0]), SafeToString(isolate, info[1]),
        self->PtrForHandle(info, 2), call_id);
    // Returns [promise, requestId]: the JS side uses requestId to read the body and to cancel
    v8::Local<v8::Array> pair = v8::Array::New(isolate, 2);
    pair->Set(ctx, 0, resolver->GetPromise()).Check();
    pair->Set(ctx, 1, v8::Integer::New(isolate, request_id)).Check();
    info.GetReturnValue().Set(pair);
  }

  static void NativeFetchReadBody(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.fetch_read_body || info.Length() < 2) return;

    v8::Local<v8::Promise::Resolver> resolver;
    if (!v8::Promise::Resolver::New(ctx).ToLocal(&resolver)) return;
    const int call_id = self->next_call_id++;
    self->pending_calls[call_id].Reset(isolate, resolver);
    self->host.fetch_read_body(info[0]->Int32Value(ctx).FromMaybe(0),
                               SafeToString(isolate, info[1]), call_id);
    info.GetReturnValue().Set(resolver->GetPromise());
  }

  static void NativeFetchCancel(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.fetch_cancel || info.Length() < 1) return;
    self->host.fetch_cancel(info[0]->Int32Value(ctx).FromMaybe(0));
  }

  static void NativeFetchRelease(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.fetch_release || info.Length() < 1) return;
    self->host.fetch_release(info[0]->Int32Value(ctx).FromMaybe(0));
  }

  // The base of crypto.getRandomValues. Argument checks (is it an integer typed array, is it over
  // 65536 bytes) are done on the JS side; this only fills the bytes the view covers.
  // Note it is **the view's range**: both byteOffset and byteLength count, not the whole buffer
  static void NativeRandomFill(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    info.GetReturnValue().Set(false);
    if (!self->host.fill_random || info.Length() < 1 || !info[0]->IsArrayBufferView()) return;
    v8::Local<v8::ArrayBufferView> view = info[0].As<v8::ArrayBufferView>();
    const size_t length = view->ByteLength();
    if (length == 0) {
      info.GetReturnValue().Set(true);
      return;
    }
    std::shared_ptr<v8::BackingStore> store = view->Buffer()->GetBackingStore();
    uint8_t* bytes = static_cast<uint8_t*>(store->Data()) + view->ByteOffset();
    info.GetReturnValue().Set(self->host.fill_random(bytes, length));
  }

  // crypto.subtle: cryptoOp(op, hash, iterations, length, inputs) -> Promise<ArrayBuffer>.
  // inputs is an array of Uint8Arrays; their bytes are copied into the request, so the JS side may
  // change them afterwards. The arguments were checked by 29-subtle-crypto.js; a malformed call
  // here is a bug in it and throws a TypeError
  static void NativeCryptoOp(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (info.Length() < 5 || !info[0]->IsString() || !info[1]->IsString() ||
        !info[2]->IsNumber() || !info[3]->IsNumber() || !info[4]->IsArray()) {
      isolate->ThrowException(v8::Exception::TypeError(
          V8Str(isolate, "cryptoOp(op, hash, iterations, length, inputs)")));
      return;
    }
    CryptoRequest request;
    request.op = SafeToString(isolate, info[0]);
    request.hash = SafeToString(isolate, info[1]);
    request.iterations = info[2]->Uint32Value(ctx).FromMaybe(0);
    request.length = info[3]->Uint32Value(ctx).FromMaybe(0);
    v8::Local<v8::Array> inputs = info[4].As<v8::Array>();
    for (uint32_t i = 0; i < inputs->Length(); ++i) {
      v8::Local<v8::Value> item;
      if (!inputs->Get(ctx, i).ToLocal(&item) || !item->IsUint8Array()) {
        isolate->ThrowException(v8::Exception::TypeError(
            V8Str(isolate, "cryptoOp: every input must be a Uint8Array")));
        return;
      }
      v8::Local<v8::Uint8Array> view = item.As<v8::Uint8Array>();
      std::vector<uint8_t> bytes(view->ByteLength());
      if (!bytes.empty()) view->CopyContents(bytes.data(), bytes.size());
      request.inputs.push_back(std::move(bytes));
    }

    if (!self->host.crypto_op) {
      isolate->ThrowException(v8::Exception::Error(
          V8Str(isolate, "crypto.subtle is not available on this platform")));
      return;
    }

    v8::Local<v8::Promise::Resolver> resolver;
    if (!v8::Promise::Resolver::New(ctx).ToLocal(&resolver)) return;
    const int call_id = self->next_call_id++;
    self->pending_calls[call_id].Reset(isolate, resolver);
    info.GetReturnValue().Set(resolver->GetPromise());
    self->host.crypto_op(std::move(request), call_id);
  }

  // URL parsing. A string goes in, JSON of the parts comes out; returns null when it cannot parse.
  static void NativeParseURL(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    if (!self->host.parse_url || info.Length() < 2) return;
    const std::string json = self->host.parse_url(SafeToString(isolate, info[0]),
                                                  SafeToString(isolate, info[1]));
    if (json.empty()) return;  // The JS side receives undefined and treats it as a parse failure
    v8::Local<v8::String> text;
    if (!NativeText(isolate, json, &text)) {
      isolate->ThrowException(v8::Exception::RangeError(V8Str(isolate, kTextTooLong)));
      return;
    }
    info.GetReturnValue().Set(text);
  }

  // The base of setTimeout / setInterval. Argument handling (passing extra arguments through,
  // type checks) is done in nacre.js; this accepts only (Function, number, boolean).
  static void NativeAddTimer(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (info.Length() < 3 || !info[0]->IsFunction()) return;
    const double delay = info[1]->NumberValue(ctx).FromMaybe(0.0);
    const int id = self->AddTimer(info[0].As<v8::Function>(), delay,
                                  info[2]->BooleanValue(isolate));
    info.GetReturnValue().Set(id);
  }

  // performance.now(): milliseconds since the engine started, fractional and monotonic.
  // No precision reduction: browsers add that against timing attacks, but our JS is packed into
  // the app by the developer
  static void NativeNow(const v8::FunctionCallbackInfo<v8::Value>& info) {
    Impl* self = From(info.GetIsolate());
    info.GetReturnValue().Set(NowMs() - self->origin_mono_ms);
  }

  static void NativeTimeOrigin(const v8::FunctionCallbackInfo<v8::Value>& info) {
    Impl* self = From(info.GetIsolate());
    info.GetReturnValue().Set(self->origin_wall_ms);
  }

  static void NativeRemoveTimer(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (info.Length() < 1) return;
    self->RemoveTimer(info[0]->Int32Value(ctx).FromMaybe(0));
  }

  static void NativeClassCall(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.call_class_object_method || info.Length() < 4) return;
    std::string packed;
    if (!PackArg(isolate, info[2], &packed)) return;
    std::string error;
    NativeObjectRef ref = self->host.call_class_object_method(
        SafeToString(isolate, info[0]), SafeToString(isolate, info[1]),
        packed, self->HandlesToPtrs(ctx, info[3]), &error);
    if (Rejected(isolate, error)) return;
    v8::Local<v8::Object> wrapper = self->WrapNative(ctx, ref);
    if (!wrapper.IsEmpty()) info.GetReturnValue().Set(wrapper);
  }

  // Class methods whose return value is not a native object, such as CATransaction.begin()
  static void NativeClassCallValue(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.call_class_method || info.Length() < 4) return;
    std::string packed;
    if (!PackArg(isolate, info[2], &packed)) return;
    std::string error;
    std::string result = self->host.call_class_method(
        SafeToString(isolate, info[0]), SafeToString(isolate, info[1]),
        packed, self->HandlesToPtrs(ctx, info[3]), &error);
    if (Rejected(isolate, error)) return;
    v8::Local<v8::String> text;
    if (!NativeText(isolate, result, &text)) {
      isolate->ThrowException(v8::Exception::RangeError(V8Str(isolate, kTextTooLong)));
      return;
    }
    info.GetReturnValue().Set(text);
  }

  // Methods with arguments whose return value is JSON-encoded
  static void NativeCall(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.call_method || info.Length() < 4) return;
    std::string packed;
    if (!PackArg(isolate, info[2], &packed)) return;
    std::string error;
    std::string result = self->host.call_method(
        ptr, SafeToString(isolate, info[1]), packed,
        self->HandlesToPtrs(ctx, info[3]), &error);
    if (Rejected(isolate, error)) return;
    v8::Local<v8::String> text;
    if (!NativeText(isolate, result, &text)) {
      isolate->ThrowException(v8::Exception::RangeError(V8Str(isolate, kTextTooLong)));
      return;
    }
    info.GetReturnValue().Set(text);
  }

  // Methods with arguments whose return value is a native object
  static void NativeCallObject(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.call_object_method || info.Length() < 4) return;
    std::string packed;
    if (!PackArg(isolate, info[2], &packed)) return;
    std::string error;
    NativeObjectRef ref = self->host.call_object_method(
        ptr, SafeToString(isolate, info[1]), packed,
        self->HandlesToPtrs(ctx, info[3]), &error);
    if (Rejected(isolate, error)) return;
    v8::Local<v8::Object> wrapper = self->WrapNative(ctx, ref);
    if (!wrapper.IsEmpty()) info.GetReturnValue().Set(wrapper);
  }

  // Properties whose value is an array of native objects, such as subviews
  // Subscribes to or unsubscribes from one type of event on an object: (handle, type, on)
  static void NativeSubscribe(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.set_event_subscription || info.Length() < 3) return;
    // Native event names never contain \0, so one that does can only be a custom event and is not
    // passed down: both sides convert it as a C string somewhere, so 'traitchange\0x' would be cut
    // to traitchange, and unsubscribing from it would also close the real subscription
    std::string type = SafeToString(isolate, info[1]);
    if (type.find('\0') != std::string::npos) return;
    std::string error;
    self->host.set_event_subscription(ptr, type, info[2]->BooleanValue(isolate), &error);
    Rejected(isolate, error);
  }

  // Methods that return an array of native objects. The only difference from
  // NativeObjectArrayProperty is that they take arguments, so they also take an error out
  // parameter: "no match" returns an empty array, "wrong question" throws TypeError.
  static void NativeCallObjectArray(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.call_object_array_method || info.Length() < 4) return;
    std::string packed;
    if (!PackArg(isolate, info[2], &packed)) return;
    std::string error;
    std::vector<NativeObjectRef> refs = self->host.call_object_array_method(
        ptr, SafeToString(isolate, info[1]), packed,
        self->HandlesToPtrs(ctx, info[3]), &error);
    if (Rejected(isolate, error)) return;
    v8::Local<v8::Array> out = v8::Array::New(isolate, (int)refs.size());
    for (uint32_t i = 0; i < refs.size(); i++) {
      v8::Local<v8::Object> wrapper = self->WrapNative(ctx, refs[i]);
      if (wrapper.IsEmpty()) continue;
      if (out->Set(ctx, i, wrapper).IsNothing()) return;
    }
    info.GetReturnValue().Set(out);
  }

  static void NativeObjectArrayProperty(
      const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.read_object_array_property) return;
    std::vector<NativeObjectRef> refs =
        self->host.read_object_array_property(ptr, SafeToString(isolate, info[1]));
    v8::Local<v8::Array> out = v8::Array::New(isolate, (int)refs.size());
    for (uint32_t i = 0; i < refs.size(); i++) {
      v8::Local<v8::Object> wrapper = self->WrapNative(ctx, refs[i]);
      if (wrapper.IsEmpty()) continue;
      if (out->Set(ctx, i, wrapper).IsNothing()) return;
    }
    info.GetReturnValue().Set(out);
  }

  // Class-level properties: (className, name) -> wrapper or undefined
  static void NativeClassObjectProperty(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();
    if (!self->host.read_class_object_property || info.Length() < 2) return;
    NativeObjectRef ref = self->host.read_class_object_property(
        SafeToString(isolate, info[0]), SafeToString(isolate, info[1]));
    v8::Local<v8::Object> wrapper = self->WrapNative(ctx, ref);
    if (!wrapper.IsEmpty()) info.GetReturnValue().Set(wrapper);
  }

  static void NativeCallVoid(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.call_void_method) return;
    std::string error;
    self->host.call_void_method(ptr, SafeToString(isolate, info[1]), &error);
    Rejected(isolate, error);
  }

  // Async methods: (handle, name, jsonArgs) -> Promise<boolean>
  static void NativeCallAsync(const v8::FunctionCallbackInfo<v8::Value>& info) {
    v8::Isolate* isolate = info.GetIsolate();
    Impl* self = From(isolate);
    v8::Local<v8::Context> ctx = isolate->GetCurrentContext();

    // Arguments that cannot be written (BigInt, cycles) throw right here, at the same point
    // JSON.stringify would throw
    std::string packed;
    v8::Local<v8::Value> args = info.Length() > 2 ? info[2] : v8::Array::New(isolate).As<v8::Value>();
    if (!PackArg(isolate, args, &packed)) return;

    v8::Local<v8::Promise::Resolver> resolver;
    if (!v8::Promise::Resolver::New(ctx).ToLocal(&resolver)) return;
    info.GetReturnValue().Set(resolver->GetPromise());

    void* ptr = self->PtrForHandle(info, 0);
    if (!ptr || !self->host.call_async) {
      (void)resolver->Resolve(ctx, v8::Boolean::New(isolate, false));
      return;
    }
    int id = self->next_call_id++;
    self->pending_calls[id].Reset(isolate, resolver);
    self->host.call_async(
        ptr, SafeToString(isolate, info[1]), packed,
        info.Length() > 3 ? self->HandlesToPtrs(ctx, info[3]) : std::vector<void*>{},
        id);
  }

  void InstallNativeBridge(v8::Local<v8::Context> ctx) {
    v8::Local<v8::Object> bridge = v8::Object::New(isolate);
    struct Entry {
      const char* name;
      v8::FunctionCallback fn;
    };
    const Entry entries[] = {
        {"infoJSON", NativeInfoJSON},
        {"environmentJSON", NativeEnvironmentJSON},
        {"openURL", NativeOpenURL},
        {"setIdleTimerDisabled", NativeSetIdleTimerDisabled},
        {"setEventSink", NativeSetEventSink},
        {"setWrapperFactory", NativeSetWrapperFactory},
        {"setErrorFactory", NativeSetErrorFactory},
        {"scenes", NativeScenes},
        {"setObjectEventSink", NativeSetObjectEventSink},
        {"setBlockSink", NativeSetBlockSink},
        {"reportError", NativeReportError},
        {"getProp", NativeGetProperty},
        {"setProp", NativeSetProperty},
        {"getObjProp", NativeGetObjectProperty},
        {"setObjProp", NativeSetObjectProperty},
        {"construct", NativeConstruct},
        {"callVoid", NativeCallVoid},
        {"classObjProp", NativeClassObjectProperty},
        {"classCall", NativeClassCall},
        {"classCallValue", NativeClassCallValue},
        {"parseURL", NativeParseURL},
        {"readObjectAsync", NativeReadObjectAsync},
        {"createBlob", NativeCreateBlob},
        {"fetchStart", NativeFetchStart},
        {"fetchReadBody", NativeFetchReadBody},
        {"fetchCancel", NativeFetchCancel},
        {"fetchRelease", NativeFetchRelease},
        {"addTimer", NativeAddTimer},
        {"removeTimer", NativeRemoveTimer},
        {"now", NativeNow},
        {"randomFill", NativeRandomFill},
        {"cryptoOp", NativeCryptoOp},
        {"timeOrigin", NativeTimeOrigin},
        {"call", NativeCall},
        {"callObj", NativeCallObject},
        {"getObjArray", NativeObjectArrayProperty},
        {"setObjArray", NativeSetObjectArrayProperty},
        {"callObjArray", NativeCallObjectArray},
        {"subscribe", NativeSubscribe},
        {"callAsync", NativeCallAsync},
    };
    for (const Entry& e : entries) {
      v8::Local<v8::Function> fn = v8::Function::New(ctx, e.fn).ToLocalChecked();
      bridge->Set(ctx, V8Str(isolate, e.name), fn).Check();
    }
    // The base of TextEncoder / TextDecoder / atob / btoa / structuredClone.
    // They need nothing from the host, so they are not in the table above but in a file of their own
    InstallWebGlobals(isolate, ctx, bridge);
    ctx->Global()->Set(ctx, V8Str(isolate, "__nacre_native"), bridge).Check();
  }

  void InstallConsole(v8::Local<v8::Context> ctx) {
    v8::Local<v8::Object> console = v8::Object::New(isolate);
    struct Entry {
      const char* name;
      LogLevel level;
    };
    const Entry entries[] = {
        {"debug", LogLevel::Debug}, {"log", LogLevel::Log},     {"info", LogLevel::Info},
        {"warn", LogLevel::Warn},   {"error", LogLevel::Error},
    };
    for (const Entry& e : entries) {
      v8::Local<v8::Value> data = v8::Int32::New(isolate, static_cast<int>(e.level));
      v8::Local<v8::Function> fn =
          v8::Function::New(ctx, ConsoleCallback, data).ToLocalChecked();
      console->Set(ctx, V8Str(isolate, e.name), fn).Check();
    }
    ctx->Global()->Set(ctx, V8Str(isolate, "console"), console).Check();
  }

  // ---------- Unhandled Promise rejections ----------
  // The same skeleton as Node and browsers: register in a pending table on rejection, remove when
  // a handler is attached later, and report what's left only after the microtask queue drains.
  // That avoids false reports for code that catches later in the same turn.
  // What was reported is then remembered weakly: a handler added to it later fires
  // rejectionhandled in a queued task, as HTML's HostPromiseRejectionTracker does.

  static void PromiseRejectCallback(v8::PromiseRejectMessage message) {
    // This callback is a bare function pointer with no isolate parameter
    v8::Isolate* isolate = v8::Isolate::GetCurrent();
    if (isolate == nullptr) return;
    Impl* self = From(isolate);
    if (self == nullptr) return;

    v8::HandleScope scope(isolate);
    switch (message.GetEvent()) {
      case v8::kPromiseRejectWithNoHandler:
        self->AddRejection(message.GetPromise(), message.GetValue());
        break;
      case v8::kPromiseHandlerAddedAfterReject:
        self->HandleRejection(message.GetPromise());
        break;
      // Node once used these two events for multipleResolves, deprecated because ordinary code like
      // Promise.race() triggered it falsely. They are ignored here as well.
      case v8::kPromiseRejectAfterResolved:
      case v8::kPromiseResolveAfterResolved:
        break;
    }
  }

  void AddRejection(v8::Local<v8::Promise> promise, v8::Local<v8::Value> value) {
    PendingRejection pending;
    pending.promise.Reset(isolate, promise);
    pending.value.Reset(isolate, value);
    pending_rejections.push_back(std::move(pending));
  }

  // A handler was added to a promise that was rejected without one (V8 reports this once per
  // promise). HTML's "handle" operation: if it has not been reported yet, it simply drops out of
  // the pending table; if it was reported with unhandledrejection, rejectionhandled is fired for
  // it in a queued task.
  void HandleRejection(v8::Local<v8::Promise> promise) {
    for (auto it = pending_rejections.begin(); it != pending_rejections.end(); ++it) {
      if (promise == it->promise) {
        pending_rejections.erase(it);
        return;
      }
    }
    for (auto it = outstanding_rejections.begin(); it != outstanding_rejections.end(); ++it) {
      if (promise == *it) {
        outstanding_rejections.erase(it);
        handled_rejections.emplace_back(isolate, promise);
        ScheduleHandledFlush();
        return;
      }
    }
  }

  void RememberOutstanding(v8::Local<v8::Promise> promise) {
    // Drop the slots of promises the GC has already collected
    outstanding_rejections.erase(
        std::remove_if(outstanding_rejections.begin(), outstanding_rejections.end(),
                       [](const v8::Global<v8::Promise>& g) { return g.IsEmpty(); }),
        outstanding_rejections.end());
    outstanding_rejections.emplace_back(isolate, promise);
    // A weak handle with no callback: V8 empties it when the promise is collected, and moving it
    // inside the vector is allowed
    outstanding_rejections.back().SetWeak();
  }

  // Call only after the microtask queue has drained: whatever is still in the table at that point
  // is truly unhandled.
  void FlushRejections() {
    if (pending_rejections.empty()) return;
    // Must enter the isolate itself: this function now has two call paths, a synchronous one (on a JS
    // call stack, with an Isolate::Scope already outside) and an asynchronous one (posted via
    // post_task, with no scope at all). Nested entry is safe; without it, Context::Enter segfaults.
    v8::Isolate::Scope isolate_scope(isolate);
    // Take them out first: reporting (JSON.stringify, toString) may produce new rejections, which
    // are left for the next settlement.
    std::vector<PendingRejection> pending;
    pending.swap(pending_rejections);

    v8::HandleScope scope(isolate);
    v8::Local<v8::Context> ctx = context.Get(isolate);
    v8::Context::Scope context_scope(ctx);
    v8::TryCatch try_catch(isolate);
    for (PendingRejection& item : pending) {
      v8::Local<v8::Promise> promise = item.promise.Get(isolate);
      // A listener earlier in this batch may have handled it already: then it is not reported
      if (promise->HasHandler()) continue;
      v8::Local<v8::Value> reason = item.value.Get(isolate);
      // This is a synchronous dispatch on the JS thread and gets a return value, so this event is
      // cancelable
      v8::Local<v8::Object> payload = v8::Object::New(isolate);
      payload->Set(ctx, V8Str(isolate, "reason"), reason).Check();
      payload->Set(ctx, V8Str(isolate, "promise"), promise).Check();
      const bool taken = DispatchToJS(ctx, "unhandledrejection", payload);
      // Still without a handler after the listeners ran (whether or not they called
      // preventDefault): a handler added later fires rejectionhandled
      if (!promise->HasHandler()) RememberOutstanding(promise);
      if (taken) continue;  // JS took over

      std::string text = "Uncaught (in promise) " + Format(ctx, reason);
      if (host.log) host.log(LogLevel::Error, text);
    }
    if (try_catch.HasCaught()) try_catch.Reset();
  }

  void FlushHandledRejections() {
    if (handled_rejections.empty()) return;
    v8::Isolate::Scope isolate_scope(isolate);
    std::vector<v8::Global<v8::Promise>> handled;
    handled.swap(handled_rejections);

    v8::HandleScope scope(isolate);
    v8::Local<v8::Context> ctx = context.Get(isolate);
    v8::Context::Scope context_scope(ctx);
    v8::TryCatch try_catch(isolate);
    for (v8::Global<v8::Promise>& item : handled) {
      v8::Local<v8::Promise> promise = item.Get(isolate);
      v8::Local<v8::Object> payload = v8::Object::New(isolate);
      payload->Set(ctx, V8Str(isolate, "reason"), promise->Result()).Check();
      payload->Set(ctx, V8Str(isolate, "promise"), promise).Check();
      DispatchToJS(ctx, "rejectionhandled", payload);  // Not cancelable: nothing to skip
    }
    if (try_catch.HasCaught()) try_catch.Reset();
  }

  // Compiles and runs a script, returning its completion value on success. Evaluate and
  // RunBuiltinPart share this one copy: the strict-mode prefix and line_offset must match on both
  // sides, and two copies would drift sooner or later.
  //
  // All scripts run in strict mode. V8 has no "force strict" compile option, so a directive line is
  // prepended: ECMAScript requires it to be the script's first statement, and there is no other way
  // to turn it on.
  //
  // Why force it: writing a read-only property or a frozen object **fails silently** in sloppy
  // mode and throws TypeError only in strict mode; assigning to an undeclared name in sloppy mode
  // quietly creates a global variable. These are exactly the kinds of mistakes the runtime rejects
  // everywhere, and ECMAScript's own verdict is that they should throw.
  //
  // The cost is one extra line in the source, so ScriptOrigin's line_offset is set to -1 to
  // compensate, and line numbers in errors still match the lines in the file.
  v8::MaybeLocal<v8::Value> CompileAndRun(v8::Local<v8::Context> ctx, const Script& script,
                                          v8::TryCatch& try_catch) {
    const std::string source_text = "'use strict';\n" + script.source;
    v8::Local<v8::String> source;
    if (!v8::String::NewFromUtf8(isolate, source_text.data(), v8::NewStringType::kNormal,
                                 static_cast<int>(source_text.size()))
             .ToLocal(&source)) {
      if (host.log) host.log(LogLevel::Error, "Failed to load " + script.name);
      return {};
    }
    v8::ScriptOrigin origin(V8Str(isolate, script.name.c_str()), -1);
    v8::Local<v8::Script> compiled;
    if (!v8::Script::Compile(ctx, source, &origin).ToLocal(&compiled)) {
      ReportException(ctx, try_catch);
      return {};
    }
    v8::Local<v8::Value> result;
    if (!compiled->Run(ctx).ToLocal(&result)) {
      ReportException(ctx, try_catch);
      return {};
    }
    return result;
  }

  void ReportException(v8::Local<v8::Context> ctx, v8::TryCatch& try_catch) {
    // Take out everything needed first, so later calls into JS are unaffected by the TryCatch state
    v8::Local<v8::Value> exception = try_catch.Exception();
    v8::Local<v8::Message> message = try_catch.Message();
    v8::Local<v8::Value> stack;
    if (!try_catch.StackTrace(ctx).ToLocal(&stack)) stack = v8::Local<v8::Value>();
    ReportValue(ctx, exception, message, stack);
  }

  // Reports an exception as uncaught: dispatch the error event first, and print the default log if
  // nobody calls preventDefault. Two sources share this: what the engine catches itself (above),
  // and what JS caught and hands over (thrown by EventTarget listeners, see NativeReportError)
  void ReportValue(v8::Local<v8::Context> ctx, v8::Local<v8::Value> exception,
                   v8::Local<v8::Message> message, v8::Local<v8::Value> stack) {
    std::string summary;
    std::string file;
    int line = 0;
    std::string text;
    if (!message.IsEmpty()) {
      file = ToUtf8(isolate, message->GetScriptResourceName());
      line = message->GetLineNumber(ctx).FromMaybe(0);
      summary = ToUtf8(isolate, message->Get());
      // The message V8 gives already starts with Uncaught ("Uncaught Error: …"); don't add it again.
      // Adding it unconditionally would print "Uncaught Uncaught Error: …" in the default log
      const bool prefixed = summary.rfind("Uncaught", 0) == 0;
      text += (prefixed ? "" : "Uncaught ") + summary + "\n    at " + file + ":" +
              std::to_string(line);
    }
    if (!stack.IsEmpty() && stack->IsString()) {
      text += "\n" + ToUtf8(isolate, stack);
    } else if (message.IsEmpty()) {
      summary = SafeToString(isolate, exception);
      text = "Uncaught " + summary;
    }

    // Give JS the chance to take over. When the error handler itself fails, don't dispatch
    // recursively; go straight to the default log
    if (!dispatching_error) {
      dispatching_error = true;
      v8::Local<v8::Object> payload = v8::Object::New(isolate);
      payload->Set(ctx, V8Str(isolate, "message"), Utf8(isolate, summary)).Check();
      payload->Set(ctx, V8Str(isolate, "error"), exception).Check();
      payload->Set(ctx, V8Str(isolate, "filename"), Utf8(isolate, file)).Check();
      payload->Set(ctx, V8Str(isolate, "lineno"), v8::Integer::New(isolate, line)).Check();
      bool prevented = DispatchToJS(ctx, "error", payload);
      dispatching_error = false;
      if (prevented) return;
    }

    if (host.log) host.log(LogLevel::Error, text);
  }
};

void Engine::InitializeV8Once() {
  std::call_once(g_init_once, [] {
    // The prebuilt V8 is a lite mode build, which implies jitless; don't pass --jitless again (it is
    // a read-only flag and setting it crashes)
    // kEnabled turns on the idle task queue: V8 queues work such as incremental GC there and runs it
    // only when the host calls RunIdleTasks. The default is kDisabled, which means no idle GC.
    g_platform = v8::platform::NewDefaultPlatform(
        0, v8::platform::IdleTaskSupport::kEnabled);
    v8::V8::InitializePlatform(g_platform.get());
    v8::V8::Initialize();
  });
}

const char* Engine::V8Version() { return v8::V8::GetVersion(); }

Engine::Engine(EngineHost host) : impl_(std::make_unique<Impl>()) {
  impl_->host = std::move(host);
  impl_->allocator.reset(v8::ArrayBuffer::Allocator::NewDefaultAllocator());

  v8::Isolate::CreateParams params;
  params.array_buffer_allocator = impl_->allocator.get();
  impl_->isolate = v8::Isolate::New(params);
  impl_->isolate->SetData(0, impl_.get());
  impl_->isolate->SetPromiseRejectCallback(&Impl::PromiseRejectCallback);

  v8::Isolate::Scope isolate_scope(impl_->isolate);
  v8::HandleScope handle_scope(impl_->isolate);
  v8::Local<v8::Context> ctx = v8::Context::New(impl_->isolate);
  v8::Context::Scope context_scope(ctx);

  impl_->InstallConsole(ctx);
  impl_->InstallNativeBridge(ctx);
  impl_->context.Reset(impl_->isolate, ctx);
}

Engine::~Engine() {
  // Every Global must be released before the Isolate is destroyed
  impl_->event_sink.Reset();
  impl_->wrapper_factory.Reset();
  impl_->error_factory.Reset();
  impl_->object_event_sink.Reset();
  impl_->block_sink.Reset();
  // Each live wrapper carries a HandleKey handed to SetWeak, normally deleted only in the weak
  // callback. Reset() doesn't call weak callbacks, so they are taken back and freed here (this is
  // reached only when the host shuts the runtime down within the same process)
  for (auto& entry : impl_->wrappers) {
    if (!entry.second.IsEmpty() && entry.second.IsWeak()) {
      delete entry.second.ClearWeak<Impl::HandleKey>();
    }
  }
  impl_->wrappers.clear();
  for (const auto& entry : impl_->handle_to_ptr) {
    if (impl_->host.release_native) impl_->host.release_native(entry.second);
  }
  impl_->handle_to_ptr.clear();
  impl_->ptr_to_handle.clear();
  impl_->pending_calls.clear();
  impl_->pending_rejections.clear();
  impl_->outstanding_rejections.clear();
  impl_->handled_rejections.clear();
  impl_->context.Reset();
  impl_->isolate->Dispose();
}

bool Engine::Evaluate(const Script& script) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);

  bool ok = false;
  {
    v8::TryCatch try_catch(isolate);
    ok = !impl_->CompileAndRun(ctx, script, try_catch).IsEmpty();
  }

  // The microtask policy is the default kAuto: microtasks have run when Run returns, so
  // rejections can be settled here.
  impl_->ScheduleRejectionFlush();
  return ok;
}

bool Engine::RunBuiltinPart(const Script& script) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);

  bool ok = false;
  {
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::Value> fn;
    if (impl_->CompileAndRun(ctx, script, try_catch).ToLocal(&fn)) {
      if (!fn->IsFunction()) {
        if (impl_->host.log) {
          impl_->host.log(LogLevel::Error,
                          script.name + " must be a single function expression");
        }
      } else {
        if (impl_->builtin_ctx.IsEmpty()) {
          impl_->builtin_ctx.Reset(isolate, v8::Object::New(isolate));
        }
        v8::Local<v8::Value> args[] = {impl_->builtin_ctx.Get(isolate)};
        v8::Local<v8::Value> ignored;
        if (!fn.As<v8::Function>()->Call(ctx, v8::Undefined(isolate), 1, args).ToLocal(&ignored)) {
          impl_->ReportException(ctx, try_catch);
        } else {
          ok = true;
        }
      }
    }
  }

  impl_->ScheduleRejectionFlush();
  return ok;
}

void Engine::FinishBuiltinParts() { impl_->builtin_ctx.Reset(); }

void Engine::EmitAppEvent(const std::string& type) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  if (impl_->event_sink.IsEmpty()) return;  // The built-in script hasn't run yet

  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  {
    impl_->DispatchToJS(ctx, type.c_str(), v8::Undefined(isolate));
  }
  impl_->ScheduleRejectionFlush();
}

void Engine::EmitAppEventWithObject(const std::string& type, const std::string& key,
                                    const NativeObjectRef& ref) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  if (impl_->event_sink.IsEmpty()) return;

  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx, ref);
  v8::Local<v8::Object> payload = v8::Object::New(isolate);
  payload
      ->Set(ctx, V8Str(isolate, key.c_str()),
            wrapper.IsEmpty() ? v8::Local<v8::Value>(v8::Null(isolate)) : wrapper)
      .Check();
  impl_->DispatchToJS(ctx, type.c_str(), payload);
  impl_->ScheduleRejectionFlush();
}

void Engine::EmitObjectEvent(const NativeObjectRef& target, const std::string& type) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  if (impl_->object_event_sink.IsEmpty()) return;

  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  const bool rebuilt = !impl_->HasWrapper(target.ptr);
  v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx, target);
  if (wrapper.IsEmpty()) return;
  {
    v8::TryCatch try_catch(isolate);
    // The positions of the four arguments are fixed: wrapper, event name, payload (undefined if
    // none), and whether the wrapper was newly created for this dispatch
    v8::Local<v8::Value> argv[] = {wrapper, Utf8(isolate, type),
                                   v8::Undefined(isolate),
                                   v8::Boolean::New(isolate, rebuilt)};
    if (impl_->object_event_sink.Get(isolate)
            ->Call(ctx, ctx->Global(), 4, argv)
            .IsEmpty()) {
      impl_->ReportException(ctx, try_catch);
    }
  }
  impl_->ScheduleRejectionFlush();
}
void Engine::EmitObjectEventWith(const NativeObjectRef& target,
                                 const std::string& type,
                                 const NativeObjectRef& payload,
                                 const std::string& event_class) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  if (impl_->object_event_sink.IsEmpty()) return;

  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  const bool rebuilt = !impl_->HasWrapper(target.ptr);
  v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx, target);
  if (wrapper.IsEmpty()) return;
  {
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::Object> extra = impl_->WrapNative(ctx, payload);
    // Seventh argument: which class the event object is built with (see Engine.h). There is no
    // fifth or sixth on this path
    v8::Local<v8::Value> argv[] = {
        wrapper, Utf8(isolate, type),
        extra.IsEmpty() ? v8::Local<v8::Value>(v8::Undefined(isolate))
                        : v8::Local<v8::Value>(extra),
        v8::Boolean::New(isolate, rebuilt), v8::Boolean::New(isolate, false),
        v8::Undefined(isolate), impl_->EventClassArg(isolate, event_class)};
    if (impl_->object_event_sink.Get(isolate)
            ->Call(ctx, ctx->Global(), 7, argv)
            .IsEmpty()) {
      impl_->ReportException(ctx, try_catch);
    }
  }
  impl_->ScheduleRejectionFlush();
}

bool Engine::IsInJS() const { return impl_->isolate->InContext(); }

void Engine::CallBlock(int block_id, const std::string& args_json) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  if (impl_->block_sink.IsEmpty()) return;
  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  {
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::Value> argv[] = {v8::Integer::New(isolate, block_id),
                                   Utf8(isolate, args_json)};
    if (impl_->block_sink.Get(isolate)->Call(ctx, ctx->Global(), 2, argv).IsEmpty()) {
      // Reaching here means the built-in script's entry point itself threw; that code catches
      // exceptions thrown by listeners
      impl_->ReportException(ctx, try_catch);
    }
  }
  impl_->ScheduleRejectionFlush();
}

bool Engine::EmitObjectEventWithJSON(const NativeObjectRef& target,
                                     const std::string& type,
                                     const std::string& json, bool cancelable,
                                     const std::string& event_class) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  if (impl_->object_event_sink.IsEmpty()) return false;
  // If any step goes wrong (the wrapper can't be created, the sink throws), it counts as "not
  // canceled": the default action happens as usual, the same as with no listeners
  bool prevented = false;

  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  const bool rebuilt = !impl_->HasWrapper(target.ptr);
  v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx, target);
  if (wrapper.IsEmpty()) return false;
  {
    v8::TryCatch try_catch(isolate);
    // If it can't be parsed, treat it as no payload. Same handling as SettleJSON: better one field
    // short than a whole event dispatch failing
    v8::Local<v8::Value> extra;
    v8::Local<v8::String> payload;
    if (!NativeText(isolate, json, &payload) || !v8::JSON::Parse(ctx, payload).ToLocal(&extra)) {
      try_catch.Reset();
      extra = v8::Undefined(isolate);
    }
    // Fifth argument: whether this dispatch is cancelable (the kind where native code waits for an
    // answer on the spot)
    // Seventh argument: which class the event object is built with
    v8::Local<v8::Value> argv[] = {wrapper, Utf8(isolate, type), extra,
                                   v8::Boolean::New(isolate, rebuilt),
                                   v8::Boolean::New(isolate, cancelable),
                                   v8::Undefined(isolate),
                                   impl_->EventClassArg(isolate, event_class)};
    v8::Local<v8::Value> result;
    if (impl_->object_event_sink.Get(isolate)
            ->Call(ctx, ctx->Global(), 7, argv)
            .ToLocal(&result)) {
      // The sink returns true when a listener canceled the default action
      prevented = result->IsTrue();
    } else {
      impl_->ReportException(ctx, try_catch);
    }
  }
  impl_->ScheduleRejectionFlush();
  return prevented;
}

std::string Engine::EmitObjectEventForAnswer(const NativeObjectRef& target,
                                             const std::string& type, const std::string& json,
                                             const std::string& answer_field,
                                             const std::string& event_class) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  if (impl_->object_event_sink.IsEmpty()) return "";
  std::string answer;

  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  const bool rebuilt = !impl_->HasWrapper(target.ptr);
  v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx, target);
  if (wrapper.IsEmpty()) return "";
  {
    v8::TryCatch try_catch(isolate);
    v8::Local<v8::Value> extra;
    v8::Local<v8::String> payload;
    if (!NativeText(isolate, json, &payload) || !v8::JSON::Parse(ctx, payload).ToLocal(&extra)) {
      try_catch.Reset();
      extra = v8::Undefined(isolate);
    }
    // Sixth argument: the name of the field to hand back. When the sink sees it, it makes this field
    // writable and, after dispatch, returns its value (plain data JSON can represent) instead of
    // "canceled or not"
    v8::Local<v8::Value> argv[] = {wrapper, Utf8(isolate, type), extra,
                                   v8::Boolean::New(isolate, rebuilt),
                                   v8::Boolean::New(isolate, false),
                                   Utf8(isolate, answer_field),
                                   impl_->EventClassArg(isolate, event_class)};
    v8::Local<v8::Value> result;
    if (impl_->object_event_sink.Get(isolate)->Call(ctx, ctx->Global(), 7, argv).ToLocal(&result)) {
      v8::Local<v8::String> text;
      if (!result->IsUndefined() && !result->IsNull() &&
          v8::JSON::Stringify(ctx, result).ToLocal(&text)) {
        v8::String::Utf8Value utf8(isolate, text);
        if (*utf8 != nullptr) answer.assign(*utf8, utf8.length());
      }
      try_catch.Reset();
    } else {
      impl_->ReportException(ctx, try_catch);
    }
  }
  impl_->ScheduleRejectionFlush();
  return answer;
}

void Engine::SettleBool(int call_id, bool value) {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);

  auto it = impl_->pending_calls.find(call_id);
  if (it == impl_->pending_calls.end()) return;
  v8::Local<v8::Promise::Resolver> resolver = it->second.Get(isolate);
  impl_->pending_calls.erase(it);

  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);
  {
    v8::TryCatch try_catch(isolate);
    if (resolver->Resolve(ctx, v8::Boolean::New(isolate, value)).IsNothing()) {
      try_catch.Reset();
    }
  }
  // This is not on any JS call stack and kAuto doesn't drain microtasks automatically, so run them
  // once explicitly; otherwise code after await would not continue until the next time JS runs
  isolate->PerformMicrotaskCheckpoint();
  impl_->ScheduleRejectionFlush();
}

// ---------------------------------------------------------------------------
// Settling async calls
// ---------------------------------------------------------------------------

// The four Settle functions start the same way: enter the isolate, enter the context, take the resolver.
#define NACRE_SETTLE_PROLOGUE(call_id)                       \
  v8::Isolate* isolate = impl_->isolate;                     \
  v8::Isolate::Scope isolate_scope(isolate);                 \
  v8::HandleScope handle_scope(isolate);                     \
  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);  \
  v8::Context::Scope context_scope(ctx);                     \
  v8::Local<v8::Promise::Resolver> resolver = impl_->TakePending(call_id)

void Engine::SettleJSON(int call_id, const std::string& json) {
  NACRE_SETTLE_PROLOGUE(call_id);
  if (resolver.IsEmpty()) return;
  v8::TryCatch try_catch(isolate);
  v8::Local<v8::String> text;
  if (!NativeText(isolate, json, &text)) {
    // Too long to build: reject, with RangeError as in TextDecoder
    v8::Local<v8::Value> error = impl_->MakeError(isolate, ctx, "RangeError", kTextTooLong,
                                                  v8::Undefined(isolate));
    if (resolver->Reject(ctx, error).IsNothing()) try_catch.Reset();
    impl_->AfterSettle();
    return;
  }
  v8::Local<v8::Value> value;
  if (!v8::JSON::Parse(ctx, text).ToLocal(&value)) {
    try_catch.Reset();
    value = v8::Undefined(isolate);
  }
  if (resolver->Resolve(ctx, value).IsNothing()) try_catch.Reset();
  impl_->AfterSettle();
}

void Engine::SettleObject(int call_id, const NativeObjectRef& ref) {
  NACRE_SETTLE_PROLOGUE(call_id);
  if (resolver.IsEmpty()) return;
  v8::TryCatch try_catch(isolate);
  v8::Local<v8::Object> wrapper = impl_->WrapNative(ctx, ref);
  v8::Local<v8::Value> value =
      wrapper.IsEmpty() ? v8::Local<v8::Value>(v8::Null(isolate)) : wrapper;
  if (resolver->Resolve(ctx, value).IsNothing()) try_catch.Reset();
  impl_->AfterSettle();
}

void Engine::SettleBytes(int call_id, void* data, size_t byte_length,
                         void (*deleter)(void*, size_t, void*), void* deleter_info) {
  NACRE_SETTLE_PROLOGUE(call_id);
  if (resolver.IsEmpty()) {
    // Nobody is waiting any more (for example the request was cancelled), but the memory still has
    // to be returned
    if (deleter) deleter(data, byte_length, deleter_info);
    return;
  }
  v8::TryCatch try_catch(isolate);
  // Zero copy: V8 takes over this memory and calls the deleter when GC collects the ArrayBuffer.
  // So once the caller hands over ownership, it must not touch this memory again.
  std::unique_ptr<v8::BackingStore> store =
      v8::ArrayBuffer::NewBackingStore(data, byte_length, deleter, deleter_info);
  v8::Local<v8::ArrayBuffer> buffer = v8::ArrayBuffer::New(isolate, std::move(store));
  if (resolver->Resolve(ctx, buffer).IsNothing()) try_catch.Reset();
  impl_->AfterSettle();
}

void Engine::RejectCall(int call_id, const std::string& name,
                        const std::string& message, const std::string& detail_json) {
  NACRE_SETTLE_PROLOGUE(call_id);
  if (resolver.IsEmpty()) return;
  v8::TryCatch try_catch(isolate);
  // Which class is built is decided by the built-in script's factory (05-dom-exception.js):
  // TypeError, DOMException, or the platform's error. The raw values from the system (domain /
  // code) are passed along: the upper layer gets a usable category (err.name), and the lower
  // layer keeps the facts (err.cause or the error itself)
  v8::Local<v8::Value> detail = v8::Undefined(isolate);
  v8::Local<v8::String> detail_text;
  if (!detail_json.empty() && (!NativeText(isolate, detail_json, &detail_text) ||
                               !v8::JSON::Parse(ctx, detail_text).ToLocal(&detail))) {
    try_catch.Reset();
    detail = v8::Undefined(isolate);
  }
  v8::Local<v8::Value> error = impl_->MakeError(isolate, ctx, name, message, detail);
  if (resolver->Reject(ctx, error).IsNothing()) try_catch.Reset();
  impl_->AfterSettle();
}

#undef NACRE_SETTLE_PROLOGUE

// ---------------------------------------------------------------------------
// Timers
// ---------------------------------------------------------------------------

int Engine::Impl::AddTimer(v8::Local<v8::Function> callback, double delay_ms,
                           bool repeats) {
  if (callback.IsEmpty()) return 0;
  const int id = next_timer_id++;
  TimerEntry entry;
  entry.id = id;
  entry.due_ms = NowMs() + std::max(0.0, delay_ms);
  entry.repeats = repeats;
  entry.interval_ms = repeats ? std::max(0.0, delay_ms) : 0.0;
  entry.seq = next_timer_seq++;
  entry.callback.Reset(isolate, callback);
  timers.push_back(std::move(entry));
  std::push_heap(timers.begin(), timers.end(), LaterFirst{});
  ScheduleNextWakeup();
  return id;
}

void Engine::Impl::RemoveTimer(int id) {
  if (id != 0 && id == firing_timer_id) {
    // The one being cancelled is the one running right now; it isn't in the heap, so all we can do is
    // note it and keep it from going back in
    firing_timer_cancelled = true;
    return;
  }
  // Lazy deletion: removing an element from the middle of the heap is O(n), while Resetting the
  // callback is enough to keep it from running, and it also drops the strong reference to the JS
  // function right away, so nothing "stays around for an hour after cancellation".
  // The empty entry stays in the heap and is skipped when popped.
  for (TimerEntry& entry : timers) {
    if (entry.id == id) {
      entry.callback.Reset();
      break;
    }
  }
  ScheduleNextWakeup();
}

void Engine::FireDueTimers() {
  v8::Isolate* isolate = impl_->isolate;
  v8::Isolate::Scope isolate_scope(isolate);
  v8::HandleScope handle_scope(isolate);
  v8::Local<v8::Context> ctx = impl_->context.Get(isolate);
  v8::Context::Scope context_scope(ctx);

  impl_->scheduled_wakeup_at = -1;  // This arrangement has been fulfilled
  impl_->firing_timers = true;

  // Starvation guard: handle only timers that were in the heap "before this round began". Ones
  // newly registered in callbacks have larger seq and wait for the next round; otherwise
  // setTimeout(function f(){setTimeout(f,0)},0) would loop forever within one wakeup and the main
  // thread would never get back to the run loop.
  const uint64_t limit = impl_->next_timer_seq;
  const double budget_end = Impl::NowMs() + kTimerBudgetMs;

  while (!impl_->timers.empty()) {
    const Impl::TimerEntry& top = impl_->timers.front();
    if (top.callback.IsEmpty()) {  // Cancelled
      std::pop_heap(impl_->timers.begin(), impl_->timers.end(), Impl::LaterFirst{});
      impl_->timers.pop_back();
      continue;
    }
    if (top.due_ms > Impl::NowMs()) break;  // Not due yet
    if (top.seq >= limit) break;            // Added in this round

    std::pop_heap(impl_->timers.begin(), impl_->timers.end(), Impl::LaterFirst{});
    Impl::TimerEntry entry = std::move(impl_->timers.back());
    impl_->timers.pop_back();

    const double started = Impl::NowMs();
    impl_->firing_timer_id = entry.id;
    impl_->firing_timer_cancelled = false;
    {
      v8::TryCatch try_catch(isolate);
      v8::Local<v8::Function> fn = entry.callback.Get(isolate);
      if (fn->Call(ctx, ctx->Global(), 0, nullptr).IsEmpty()) {
        impl_->ReportException(ctx, try_catch);
      }
    }
    // Run a microtask checkpoint after every task, as the HTML spec and Chromium do.
    // Batching them up would make await continuations one step late.
    isolate->PerformMicrotaskCheckpoint();
    impl_->firing_timer_id = 0;

    const double cost = Impl::NowMs() - started;
    if (cost > kLongTaskMs && impl_->host.log) {
      char buf[128];
      std::snprintf(buf, sizeof(buf),
                    "Timer callback blocked the main thread for %.0f ms; this frame will drop", cost);
      impl_->host.log(LogLevel::Warn, buf);
    }

    if (entry.repeats && !impl_->firing_timer_cancelled) {
      // setInterval: advance on the original cadence without accumulating drift; if it falls too far
      // behind, restart the timing rather than firing catch-up bursts (a dozen calls in a row after the
      // main thread was stuck is meaningless).
      //
      // With an interval of 0 it is due again immediately, but below it gets a new seq, and this round
      // handles only those from "before this round began" (limit above), so it always waits for the
      // next round, returning to the main queue in between. It is the same path as
      // setTimeout(function f(){ setTimeout(f, 0) }, 0): the UI refreshes as usual and touches and
      // system events arrive as usual (both measured); the cost is that the main thread keeps spinning.
      // **No minimum interval is set.**
      entry.due_ms += entry.interval_ms;
      const double now = Impl::NowMs();
      if (entry.due_ms <= now) entry.due_ms = now + entry.interval_ms;
      entry.seq = impl_->next_timer_seq++;
      impl_->timers.push_back(std::move(entry));
      std::push_heap(impl_->timers.begin(), impl_->timers.end(), Impl::LaterFirst{});
    }

    // When the budget is used up, yield the main thread: the run loop has to go around once to commit
    // the CA transaction (rendering), respond to touches and run incremental GC. The remaining due
    // timers wait for the next round.
    if (Impl::NowMs() >= budget_end) break;
  }

  impl_->firing_timers = false;
  impl_->ScheduleNextWakeup();
  impl_->ScheduleRejectionFlush();
}

void Engine::RunIdleTasks(double idle_time_in_seconds) {
  v8::Isolate::Scope isolate_scope(impl_->isolate);
  v8::platform::RunIdleTasks(g_platform.get(), impl_->isolate, idle_time_in_seconds);
}

void Engine::NotifyMemoryPressure() {
  v8::Isolate::Scope isolate_scope(impl_->isolate);
  impl_->isolate->MemoryPressureNotification(v8::MemoryPressureLevel::kCritical);
}

void Engine::PumpMessageLoop() {
  v8::Isolate::Scope isolate_scope(impl_->isolate);
  while (v8::platform::PumpMessageLoop(g_platform.get(), impl_->isolate)) {
  }
  impl_->ScheduleRejectionFlush();
}

}  // namespace nacre
