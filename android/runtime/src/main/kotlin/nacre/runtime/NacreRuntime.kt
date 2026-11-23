// The runtime's entry point on the Kotlin side. It only creates the engine, runs scripts and shuts
// the engine down, with no scheduling: what the App does is decided entirely by JS.
package nacre.runtime

import android.os.Looper

class NacreRuntime private constructor(private var handle: Long) : AutoCloseable {

    // Executes a script. If there is an uncaught exception, the error has already been logged to
    // logcat and false is returned
    fun evaluate(name: String, source: ByteArray): Boolean {
        checkThread()
        check(handle != 0L) { "NacreRuntime is closed" }
        return nativeEvaluate(handle, name.toByteArray(Charsets.UTF_8), source)
    }

    override fun close() {
        checkThread()
        if (handle == 0L) return
        nativeDestroy(handle)
        handle = 0L
    }

    companion object {
        init {
            System.loadLibrary("nacre")
        }

        // JS runs on the main thread; every engine method may only be called on the main thread
        fun create(): NacreRuntime {
            checkThread()
            return NacreRuntime(nativeCreate())
        }

        val v8Version: String
            get() = nativeV8Version()

        private fun checkThread() {
            check(Looper.myLooper() == Looper.getMainLooper()) {
                "NacreRuntime must be used on the main thread"
            }
        }

        @JvmStatic private external fun nativeCreate(): Long
        @JvmStatic private external fun nativeEvaluate(handle: Long, name: ByteArray, source: ByteArray): Boolean
        @JvmStatic private external fun nativeDestroy(handle: Long)
        @JvmStatic private external fun nativeV8Version(): String
    }
}
