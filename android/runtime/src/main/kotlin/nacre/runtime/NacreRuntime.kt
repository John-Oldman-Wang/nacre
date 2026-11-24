// Entry point of the runtime on the Kotlin side: creates the engine, runs the built-in scripts,
// executes the App's scripts, shuts the engine down, plus the event loop's wiring (timer wakeups,
// posted tasks, GC while the main thread is idle).
// No scheduling: what the App does is decided entirely by JS.
package nacre.runtime

import android.app.Activity
import android.os.Handler
import android.os.Looper
import android.os.MessageQueue
import kotlin.math.ceil

class NacreRuntime private constructor(activity: Activity) : AutoCloseable {
    private var handle = 0L

    // The layer between native objects and the engine. System callbacks (such as a click) come in
    // and are dispatched to JS on the next turn: native notifications do not enter JS on the spot,
    // same as iOS Settling async calls: whatever thread they come from, they are moved to the main
    // thread and then handed to the engine
    private val settle = object : Settle {
        override fun json(callId: Int, json: String) = onMain {
            nativeSettleJson(handle, callId, json.toByteArray(Charsets.UTF_8))
        }
        override fun bytes(callId: Int, data: ByteArray) = onMain { nativeSettleBytes(handle, callId, data) }
        override fun obj(callId: Int, value: Any) = onMain {
            nativeSettleObject(handle, callId, bridge.intern(value), bridge.className(value))
        }
        override fun reject(callId: Int, name: String, message: String) = onMain {
            nativeReject(handle, callId, name, message.toByteArray(Charsets.UTF_8))
        }
    }

    // Done after posting to the end of the main-thread queue (doing it on the spot would settle
    // before JS has the Promise)
    private fun onMain(block: () -> Unit) {
        handler.post { if (handle != 0L) block() }
    }

    private val bridge: NativeBridge = NativeBridge(activity, settle, object : NativeBridge.Emitter {
        override fun plain(target: Any, type: String) = onMain {
            nativeEmitObjectEvent(handle, bridge.intern(target), bridge.className(target), type)
        }
        override fun json(target: Any, type: String, json: String, eventClass: String) = onMain {
            nativeEmitObjectEventJson(handle, bridge.intern(target), bridge.className(target), type,
                                      json.toByteArray(Charsets.UTF_8), eventClass)
        }
        override fun obj(target: Any, type: String, payload: Any, eventClass: String) = onMain {
            nativeEmitObjectEventWith(handle, bridge.intern(target), bridge.className(target), type,
                                      bridge.intern(payload), bridge.className(payload), eventClass)
        }
    })

    // The engine's wakeups and posted tasks all go on this main-thread Handler, in the same queue
    // as other main-thread messages, so the order is deterministic (iOS uses the main queue, for
    // the same reason)
    private val handler = Handler(Looper.getMainLooper())

    // The "generation" of timer wakeups. The order in which timers fire is decided by the engine's
    // heap; this only wakes it up. Each new arrangement invalidates the old one: when an old
    // message wakes up on time and finds the generation does not match, it does nothing
    private var wakeupGeneration = 0L

    // When the main thread's message queue becomes empty, the idle time is given to V8 for
    // incremental GC. Returning true keeps it installed, called every time the queue becomes empty
    private val idleHandler = MessageQueue.IdleHandler {
        if (handle != 0L) {
            nativeRunIdleTasks(handle, IDLE_SECONDS)
            bridge.sweep()
        }
        true
    }

    // Executes a script. If there is an uncaught exception, the error has already been logged to
    // logcat and false is returned
    fun evaluate(name: String, source: ByteArray): Boolean {
        checkOpen()
        return nativeEvaluate(handle, name.toByteArray(Charsets.UTF_8), source)
    }

    override fun close() {
        checkThread()
        if (handle == 0L) return
        Looper.myQueue().removeIdleHandler(idleHandler)
        handler.removeCallbacksAndMessages(null)
        bridge.close()
        nativeDestroy(handle)
        handle = 0L
    }

    private fun checkOpen() {
        checkThread()
        check(handle != 0L) { "NacreRuntime is closed" }
    }

    // ---- The two calls native makes back in (JNI looks them up by name; renaming requires
    // changing NacreJni.cpp too) ----

    @Suppress("unused")
    private fun scheduleWakeup(delayMs: Double) {
        val generation = ++wakeupGeneration
        if (delayMs < 0) return  // the heap is empty: only invalidate, do not schedule a new one
        val wake = Runnable {
            if (handle != 0L && generation == wakeupGeneration) nativeFireDueTimers(handle)
        }
        // Zero delay posts straight to the end of the queue, without postDelayed. Milliseconds are
        // rounded up: waking early would find nothing due in that round
        if (delayMs <= 0) handler.post(wake) else handler.postDelayed(wake, ceil(delayMs).toLong())
    }

    @Suppress("unused")
    private fun postTask(id: Long) {
        handler.post { if (handle != 0L) nativeRunTask(handle, id) }
    }

    companion object {
        init {
            System.loadLibrary("nacre")
        }

        // Location of the built-in scripts in the package: the ones from core/builtin/parts/ that
        // Android uses, plus runtime/src/main/builtin/parts/, merged into this one directory at
        // build time (see runtime/build.gradle.kts)
        private const val PARTS_DIR = "nacre/parts"
        private const val IDLE_SECONDS = 0.005

        // Creates a runtime and runs all the built-in scripts in file-name order. JS runs on the
        // main thread; every engine method may only be called on the main thread
        fun create(activity: Activity): NacreRuntime {
            checkThread()
            val assets = activity.assets
            val runtime = NacreRuntime(activity)
            runtime.handle = nativeCreate(runtime, runtime.bridge)
            val names = assets.list(PARTS_DIR).orEmpty().filter { it.endsWith(".js") }.sorted()
            for (name in names) {
                val source = assets.open("$PARTS_DIR/$name").use { it.readBytes() }
                // Script names are the same as on iOS and show up in stack traces
                val scriptName = "nacre:internal/parts/$name"
                // Any failure is fatal: the later scripts would keep running on a half-loaded state
                check(nativeRunBuiltinPart(runtime.handle, scriptName.toByteArray(Charsets.UTF_8), source)) {
                    "Nacre builtin script failed: $scriptName"
                }
            }
            nativeFinishBuiltinParts(runtime.handle)
            Looper.myQueue().addIdleHandler(runtime.idleHandler)
            return runtime
        }

        val v8Version: String
            get() = nativeV8Version()

        private fun checkThread() {
            check(Looper.myLooper() == Looper.getMainLooper()) {
                "NacreRuntime must be used on the main thread"
            }
        }

        @JvmStatic private external fun nativeCreate(self: NacreRuntime, bridge: NativeBridge): Long
        @JvmStatic private external fun nativeRunBuiltinPart(handle: Long, name: ByteArray, source: ByteArray): Boolean
        @JvmStatic private external fun nativeFinishBuiltinParts(handle: Long)
        @JvmStatic private external fun nativeEvaluate(handle: Long, name: ByteArray, source: ByteArray): Boolean
        @JvmStatic private external fun nativeFireDueTimers(handle: Long)
        @JvmStatic private external fun nativeRunTask(handle: Long, id: Long)
        @JvmStatic private external fun nativeRunIdleTasks(handle: Long, seconds: Double)
        @JvmStatic private external fun nativeEmitObjectEvent(handle: Long, id: Long, className: String, type: String)
        @JvmStatic private external fun nativeEmitObjectEventJson(
            handle: Long, id: Long, className: String, type: String, json: ByteArray, eventClass: String)
        @JvmStatic private external fun nativeEmitObjectEventWith(
            handle: Long, id: Long, className: String, type: String,
            payloadId: Long, payloadClass: String, eventClass: String)
        @JvmStatic private external fun nativeSettleJson(handle: Long, callId: Int, json: ByteArray)
        @JvmStatic private external fun nativeSettleBytes(handle: Long, callId: Int, data: ByteArray)
        @JvmStatic private external fun nativeSettleObject(handle: Long, callId: Int, id: Long, className: String)
        @JvmStatic private external fun nativeReject(handle: Long, callId: Int, name: String, message: ByteArray)
        @JvmStatic private external fun nativeDestroy(handle: Long)
        @JvmStatic private external fun nativeV8Version(): String
    }
}
