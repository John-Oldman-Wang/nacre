// Settling async calls: after fetch, reading a Blob and the like finish in the background, the JS
// Promise is settled back on the main thread. Implemented in NacreRuntime (which hands it to the
// engine through JNI).
//
// These methods can be called from any thread: the implementation always posts to the main thread's
// queue before entering JS.
package nacre.runtime

internal interface Settle {
    // Resolves with a JSON value
    fun json(callId: Int, json: String)
    // Resolves with a run of bytes as an ArrayBuffer. The caller must not modify the array after
    // handing it over
    fun bytes(callId: Int, data: ByteArray)
    // Resolves with a native object (a Blob, for example)
    fun obj(callId: Int, value: Any)
    // Rejects. name is the error name on the JS side: TypeError, AbortError...
    fun reject(callId: Int, name: String, message: String)
}
