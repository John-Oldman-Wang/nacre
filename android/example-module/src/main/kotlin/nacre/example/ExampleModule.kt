// The example native module for Android, written only against the runtime's public classes
// (nacre.runtime.NativeModule and its companions), the way a third-party module is. The JS half is
// packages/example-module/index.js; the iOS counterpart is
// ios/Capabilities/ExampleModule/ExampleModule.swift.
//
// It registers under the name "example": methods that hand values back unchanged, ones that fail on
// purpose, ones that settle on a background thread, and ones that send events. The acceptance suite
// (acceptance-android/src/steps/native-modules.js) checks every one of them.
package nacre.example

import android.os.Looper
import nacre.runtime.NativeModule
import nacre.runtime.NativeModuleContext
import nacre.runtime.NativeModuleException
import nacre.runtime.NativeModuleProvider
import java.io.FileNotFoundException
import java.security.MessageDigest
import java.util.Date
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

// Named in this library's AndroidManifest.xml. Also hands in a second module named "example": it
// must not be registered (the first one stays)
class ExampleModuleProvider : NativeModuleProvider {
    override fun nativeModules(context: NativeModuleContext): List<NativeModule> {
        val duplicate = NativeModule("example")
        duplicate.addMethod("shadow") { "from the duplicate" }
        return listOf(exampleModule(context), duplicate)
    }
}

private val background = Executors.newSingleThreadScheduledExecutor { task ->
    Thread(task, "example-module").apply { isDaemon = true }
}

private fun onMainThread() = Looper.myLooper() == Looper.getMainLooper()

// What JS hands over is always one of these kinds; numbers are always Double
private fun typeName(value: Any?): String = when (value) {
    null -> "null"
    is Boolean -> "boolean"
    is Double -> "number"
    is String -> "string"
    is ByteArray -> "bytes"
    is List<*> -> "array"
    is Map<*, *> -> "object"
    else -> "other: " + value.javaClass.name
}

private fun patternBytes(count: Int) = ByteArray(maxOf(count, 0)) { it.toByte() }

// The module keeps this and hands it back as is from cachedBytesAsync: changing what JS got must
// not change it
private val cachedBytes = patternBytes(64)

private fun delayMs(value: Any?) = ((value as? Double) ?: 0.0).toLong()

// fail(name, message, code?) and failLater: the error described by the arguments
private fun describedError(args: List<Any?>): NativeModuleException {
    val name = args.getOrNull(0) as? String ?: "Error"
    val message = args.getOrNull(1) as? String ?: ""
    val code = (args.getOrNull(2) as? Double)?.toInt()
    return NativeModuleException(name, message, code)
}

private fun exampleModule(context: NativeModuleContext): NativeModule {
    val module = NativeModule("example")
    module.addEvent("tick")
    module.addEvent("data")

    // ---- Values ----
    module.addMethod("echo") { args -> args.firstOrNull() }
    module.addMethod("echoAll") { args -> args }
    module.addMethod("argumentCount") { args -> args.size }
    module.addMethod("typeOf") { args -> typeName(args.firstOrNull()) }
    // Kotlin's other number types returned as they are
    module.addMethod("numbers") { listOf(1, 2L, 1.5f, 2.5) }
    module.addMethod("add") { args ->
        val a = args.getOrNull(0) as? Double
        val b = args.getOrNull(1) as? Double
        if (args.size != 2 || a == null || b == null) throw NativeModuleException("TypeError", "add needs two numbers")
        a + b
    }
    module.addMethod("bytes") { args -> patternBytes(((args.firstOrNull() as? Double) ?: 0.0).toInt()) }
    module.addMethod("cachedByte") { args ->
        val index = ((args.firstOrNull() as? Double) ?: -1.0).toInt()
        if (index !in cachedBytes.indices) throw NativeModuleException("RangeError", "cachedByte index out of range")
        cachedBytes[index].toInt() and 0xff
    }
    module.addMethod("sha256") { args ->
        val data = args.firstOrNull() as? ByteArray ?: throw NativeModuleException("TypeError", "sha256 needs binary data")
        MessageDigest.getInstance("SHA-256").digest(data)
    }

    // ---- Errors ----
    module.addMethod("fail") { args -> throw describedError(args) }
    // An exception from elsewhere, the kind a third-party SDK throws
    module.addMethod("failWithException") { throw FileNotFoundException("no such file") }
    module.addMethod("unsupported") { Date() }
    module.addMethod("nonFinite") { Double.NaN }

    // ---- Threads and what the module is given ----
    module.addMethod("isMainThread") { onMainThread() }
    module.addMethod("packageName") { context.application.packageName }
    module.addMethod("currentActivity") { context.currentActivity?.javaClass?.name }
    // Ask for a collection: a promise dropped without being settled is rejected once the collector
    // has found it
    module.addMethod("gc") { Runtime.getRuntime().gc() }

    // ---- Events ----
    module.addMethod("emit") { args ->
        val type = args.firstOrNull() as? String ?: throw NativeModuleException("TypeError", "emit needs an event type")
        module.emit(type, args.getOrNull(1))
    }
    // A detail that can't cross the bridge: the event is dropped with a warning
    module.addMethod("emitUnsupported") { args ->
        module.emit(args.firstOrNull() as? String ?: "tick", mapOf("when" to Date()))
    }

    // ---- Async methods ----
    module.addAsyncMethod("echoAsync") { args, promise -> promise.resolve(args.firstOrNull()) }
    module.addAsyncMethod("echoLater") { args, promise ->
        val value = args.firstOrNull()
        background.schedule({ promise.resolve(value) }, delayMs(args.getOrNull(1)), TimeUnit.MILLISECONDS)
    }
    module.addAsyncMethod("threads") { _, promise ->
        val handlerOnMain = onMainThread()
        background.execute {
            promise.resolve(mapOf("handlerOnMain" to handlerOnMain, "settledOnMain" to onMainThread()))
        }
    }
    module.addAsyncMethod("failLater") { args, promise ->
        val error = describedError(args)
        background.schedule({ promise.reject(error) }, 10, TimeUnit.MILLISECONDS)
    }
    module.addAsyncMethod("rejectWithException") { _, promise ->
        background.execute { promise.reject(IllegalStateException("not ready")) }
    }
    module.addAsyncMethod("throwInHandler") { _, _ -> throw IllegalArgumentException("bad input") }
    module.addAsyncMethod("bytesAsync") { args, promise ->
        val count = ((args.firstOrNull() as? Double) ?: 0.0).toInt()
        background.execute { promise.resolve(patternBytes(count)) }
    }
    module.addAsyncMethod("cachedBytesAsync") { _, promise -> promise.resolve(cachedBytes) }
    module.addAsyncMethod("nestedBytesAsync") { _, promise ->
        promise.resolve(mapOf("head" to byteArrayOf(1, 2, 3), "list" to listOf(byteArrayOf(4), "x")))
    }
    module.addAsyncMethod("settleTwice") { args, promise ->
        promise.resolve(args.getOrNull(0))
        promise.resolve(args.getOrNull(1))  // Ignored the second time; the runtime logs a warning
    }
    module.addAsyncMethod("resolveThenReject") { args, promise ->
        promise.resolve(args.firstOrNull())
        promise.reject("Late", "ignored")
    }
    // Neither resolve nor reject, and the promise is not kept anywhere
    module.addAsyncMethod("drop") { _, _ -> }
    module.addAsyncMethod("unsupportedAsync") { _, promise -> promise.resolve(Date()) }
    module.addAsyncMethod("emitLater") { args, promise ->
        val type = args.getOrNull(0) as? String ?: "tick"
        val detail = args.getOrNull(1)
        background.schedule({
            module.emit(type, detail)
            promise.resolve()
        }, delayMs(args.getOrNull(2)), TimeUnit.MILLISECONDS)
    }
    return module
}
