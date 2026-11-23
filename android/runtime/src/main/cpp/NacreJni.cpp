// Entry point of the runtime on the Android side: Kotlin's NacreRuntime calls in here through JNI,
// and this hands off to core/engine. Only the runtime's own concerns (event loop, native entry
// points), no scheduling.
#include <android/log.h>
#include <jni.h>
#include <stdlib.h>

#include <cstdint>
#include <functional>
#include <memory>
#include <string>
#include <unordered_map>
#include <utility>

#include "Engine.h"
#include "UrlParts.h"

namespace {

constexpr const char* kLogTag = "Nacre";

int Priority(nacre::LogLevel level) {
  switch (level) {
    case nacre::LogLevel::Debug: return ANDROID_LOG_DEBUG;
    case nacre::LogLevel::Log:
    case nacre::LogLevel::Info: return ANDROID_LOG_INFO;
    case nacre::LogLevel::Warn: return ANDROID_LOG_WARN;
    case nacre::LogLevel::Error: return ANDROID_LOG_ERROR;
  }
  return ANDROID_LOG_INFO;
}

// One logcat entry holds about 4 KB at most; long messages are split by line, each chunk no longer
// than this
constexpr size_t kMaxChunk = 4000;

void WriteLog(nacre::LogLevel level, const std::string& message) {
  const int priority = Priority(level);
  size_t start = 0;
  do {
    size_t end = message.find('\n', start);
    if (end == std::string::npos) end = message.size();
    while (end - start > kMaxChunk) {
      // Do not cut in the middle of a UTF-8 multi-byte character
      size_t cut = start + kMaxChunk;
      while (cut > start && (static_cast<unsigned char>(message[cut]) & 0xC0) == 0x80) --cut;
      __android_log_write(priority, kLogTag, message.substr(start, cut - start).c_str());
      start = cut;
    }
    __android_log_write(priority, kLogTag, message.substr(start, end - start).c_str());
    start = end + 1;
  } while (start < message.size());
}

// The byte array is taken as UTF-8 as is: Kotlin already encoded it as UTF-8. GetStringUTFChars is
// not used: it returns Java's "modified UTF-8", which splits four-byte characters into two
// surrogates
std::string FromBytes(JNIEnv* env, jbyteArray bytes) {
  if (bytes == nullptr) return std::string();
  const jsize length = env->GetArrayLength(bytes);
  std::string out(static_cast<size_t>(length), '\0');
  if (length > 0) env->GetByteArrayRegion(bytes, 0, length, reinterpret_cast<jbyte*>(out.data()));
  return out;
}

JavaVM* g_vm = nullptr;

// The engine is used on the main thread throughout, and the main thread has long been attached to
// the JVM; this only fetches its JNIEnv
JNIEnv* CurrentEnv() {
  JNIEnv* env = nullptr;
  g_vm->GetEnv(reinterpret_cast<void**>(&env), JNI_VERSION_1_6);
  return env;
}

// One runtime: the engine, plus what calling back into the Kotlin object needs
struct Runtime {
  std::unique_ptr<nacre::Engine> engine;
  jobject self = nullptr;  // global reference to NacreRuntime
  jmethodID schedule_wakeup = nullptr;
  jmethodID post_task = nullptr;
  // Tasks handed over by post_task are kept here; Kotlin queues them on the main thread, and when
  // their turn comes they are fetched by number and run
  std::unordered_map<int64_t, std::function<void()>> tasks;
  int64_t next_task_id = 1;
};

Runtime* FromHandle(jlong handle) { return reinterpret_cast<Runtime*>(handle); }

// These entry points all come back from messages on the main thread; after a round of JS, process
// the tasks posted by the V8 platform (microtasks are drained automatically by kAuto), same as
// iOS's postToJS:
void AfterTask(Runtime* runtime) {
  if (runtime->engine) runtime->engine->PumpMessageLoop();
}

}  // namespace

extern "C" JNIEXPORT jint JNI_OnLoad(JavaVM* vm, void*) {
  g_vm = vm;
  return JNI_VERSION_1_6;
}

extern "C" JNIEXPORT jlong JNICALL
Java_nacre_runtime_NacreRuntime_nativeCreate(JNIEnv* env, jclass, jobject self) {
  nacre::Engine::InitializeV8Once();

  auto* runtime = new Runtime();
  runtime->self = env->NewGlobalRef(self);
  jclass cls = env->GetObjectClass(self);
  runtime->schedule_wakeup = env->GetMethodID(cls, "scheduleWakeup", "(D)V");
  runtime->post_task = env->GetMethodID(cls, "postTask", "(J)V");
  env->DeleteLocalRef(cls);

  nacre::EngineHost host;
  host.log = WriteLog;
  host.parse_url = [](const std::string& url, const std::string& base) {
    return nacre::ParseUrlParts(url, base);
  };
  // The system's random source (bionic's arc4random draws from the kernel's getrandom):
  // cryptographically strong, never fails
  host.fill_random = [](void* bytes, size_t length) {
    arc4random_buf(bytes, length);
    return true;
  };
  // "Call me after delay_ms"; each call replaces the previous one, a negative value cancels. Kotlin
  // schedules it with the main thread's Handler, in the same queue as other main-thread messages,
  // so the order is deterministic
  host.schedule_wakeup = [runtime](double delay_ms) {
    CurrentEnv()->CallVoidMethod(runtime->self, runtime->schedule_wakeup, delay_ms);
  };
  // Appends a task to the end of the main-thread queue. The deferred settlement of unhandled
  // rejections goes through this
  host.post_task = [runtime](std::function<void()> task) {
    const int64_t id = runtime->next_task_id++;
    runtime->tasks.emplace(id, std::move(task));
    CurrentEnv()->CallVoidMethod(runtime->self, runtime->post_task, static_cast<jlong>(id));
  };

  runtime->engine = std::make_unique<nacre::Engine>(std::move(host));
  return reinterpret_cast<jlong>(runtime);
}

extern "C" JNIEXPORT jboolean JNICALL
Java_nacre_runtime_NacreRuntime_nativeRunBuiltinPart(JNIEnv* env, jclass, jlong handle,
                                                     jbyteArray name, jbyteArray source) {
  Runtime* runtime = FromHandle(handle);
  nacre::Script script{FromBytes(env, name), FromBytes(env, source)};
  const bool ok = runtime->engine->RunBuiltinPart(script);
  AfterTask(runtime);
  return ok ? JNI_TRUE : JNI_FALSE;
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeFinishBuiltinParts(JNIEnv*, jclass, jlong handle) {
  FromHandle(handle)->engine->FinishBuiltinParts();
}

extern "C" JNIEXPORT jboolean JNICALL
Java_nacre_runtime_NacreRuntime_nativeEvaluate(JNIEnv* env, jclass, jlong handle,
                                               jbyteArray name, jbyteArray source) {
  Runtime* runtime = FromHandle(handle);
  nacre::Script script{FromBytes(env, name), FromBytes(env, source)};
  const bool ok = runtime->engine->Evaluate(script);
  AfterTask(runtime);
  return ok ? JNI_TRUE : JNI_FALSE;
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeFireDueTimers(JNIEnv*, jclass, jlong handle) {
  Runtime* runtime = FromHandle(handle);
  runtime->engine->FireDueTimers();
  AfterTask(runtime);
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeRunTask(JNIEnv*, jclass, jlong handle, jlong id) {
  Runtime* runtime = FromHandle(handle);
  auto it = runtime->tasks.find(id);
  if (it == runtime->tasks.end()) return;
  std::function<void()> task = std::move(it->second);
  runtime->tasks.erase(it);
  task();
  AfterTask(runtime);
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeRunIdleTasks(JNIEnv*, jclass, jlong handle,
                                                   jdouble seconds) {
  FromHandle(handle)->engine->RunIdleTasks(seconds);
}

extern "C" JNIEXPORT void JNICALL
Java_nacre_runtime_NacreRuntime_nativeDestroy(JNIEnv* env, jclass, jlong handle) {
  Runtime* runtime = FromHandle(handle);
  // Shut down the engine first: its destructor may still call back into the host, and self must
  // still be there then
  runtime->engine.reset();
  runtime->tasks.clear();
  env->DeleteGlobalRef(runtime->self);
  delete runtime;
}

extern "C" JNIEXPORT jstring JNICALL
Java_nacre_runtime_NacreRuntime_nativeV8Version(JNIEnv* env, jclass) {
  return env->NewStringUTF(nacre::Engine::V8Version());
}
