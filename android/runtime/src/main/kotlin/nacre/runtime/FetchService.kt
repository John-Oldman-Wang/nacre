// fetch on the native side: requests are sent with OkHttp, the fetch Promise is resolved as soon as
// the response headers arrive, and the body stays here until JS reads it (all at once, or chunk by
// chunk). Behavior follows iOS's NacreFetchService.mm.
//
// Division of work between threads:
//
//   OkHttp threads     connecting, transfer, gzip; once the headers arrive the body is read here
//                      and appended chunk by chunk
//          ↓
//   work thread pool   CPU work such as UTF-8 decoding
//          ↓
//   main thread        resolving Promises (the Settle implementation moves to the main thread)
//
// A request's state (bytes accumulated, who is waiting, whether it has finished) is guarded by its
// own lock: OkHttp's threads write to it, the main thread reads and cancels.
//
// Reading while downloading (response.body): each time JS calls read() it asks once (kind is
// "chunk"), and all the bytes accumulated at that moment are handed over as one chunk; if there are
// no bytes at all it waits until there are. Backpressure: once JS starts reading in chunks, the
// thread reading the body stops and waits when STREAM_HIGH_WATER_MARK has accumulated, and resumes
// after the data is read.
package nacre.runtime

import okhttp3.Call
import okhttp3.Callback
import okhttp3.Headers
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

internal class FetchService(private val settle: Settle) {

    private val client get() = Network.client
    private val work: ExecutorService = Executors.newCachedThreadPool { r ->
        Thread(r, "nacre.fetch.work").apply { isDaemon = true }
    }
    private val tasks = ConcurrentHashMap<Int, Task>()
    // Ids are only issued on the main thread (fetchStart comes from JS, on the main thread)
    private var nextRequestId = 1

    private class Task(val requestId: Int, val callId: Int) {
        val lock = Object()
        var call: Call? = null
        var body = ByteArrayOutputStream()
        // The response headers have been handed to JS. From this moment JS has a Response, and
        // cleaning up this record is its job (it comes to release when it is collected); requests
        // that finish before this have nobody coming to clean them up
        var responded = false
        var completed = false          // body finished downloading (success or failure)
        var error: IOException? = null
        // The Java heap could not hold a body this large while downloading: reading the body
        // rejects with RangeError, not a network error
        var outOfMemory = false
        var cancelled = false
        // The call waiting for the body. When kind is "chunk" it waits for the next chunk and gets
        // it as soon as data arrives; the others wait until the download finishes
        var pendingCallId = 0
        var pendingKind: String? = null
        var streaming = false          // JS has read it in chunks. Backpressure only applies from this moment
    }

    fun start(url: String, optionsJson: String, requestBody: NacreBlob?, callId: Int): Int {
        val request = try {
            buildRequest(url, optionsJson, requestBody)
        } catch (e: IllegalArgumentException) {
            // OkHttp only accepts http and https; invalid URLs also end up here. JS does not have
            // the Promise yet, and Settle defers to the next turn anyway
            settle.reject(callId, "TypeError", "Invalid URL: ${e.message ?: url}")
            return 0
        }
        val requestId = nextRequestId++
        val task = Task(requestId, callId)
        tasks[requestId] = task
        val call = client.newCall(request)
        task.call = call
        call.enqueue(object : Callback {
            override fun onFailure(call: Call, e: IOException) = finish(task, e)
            override fun onResponse(call: Call, response: Response) = received(task, response)
        })
        return requestId
    }

    private fun buildRequest(url: String, optionsJson: String, requestBody: NacreBlob?): Request {
        val options = runCatching { JSONObject(optionsJson) }.getOrDefault(JSONObject())
        val method = options.optString("method", "GET").uppercase()
        val headers = Headers.Builder()
        val pairs = options.optJSONArray("headers") ?: JSONArray()
        for (i in 0 until pairs.length()) {
            val pair = pairs.optJSONArray(i) ?: continue
            if (pair.length() != 2) continue
            // add, not set: multiple values for the same name must be kept
            headers.addUnsafeNonAscii(pair.getString(0), pair.getString(1))
        }
        // The request body only accepts a Blob: strings, ArrayBuffers and typed arrays have already
        // been wrapped as Blobs on the JS side. Methods like POST need an empty body for OkHttp
        // even when there is none
        val body = when {
            requestBody != null -> requestBody.data.toRequestBody()
            method in METHODS_WITH_BODY -> ByteArray(0).toRequestBody()
            else -> null
        }
        return Request.Builder().url(url).headers(headers.build()).method(method, body).build()
    }

    // The response headers arrived: resolve the Response now, and keep reading the body on this
    // thread
    private fun received(task: Task, response: Response) {
        val headerPairs = JSONArray()
        for ((name, value) in response.headers) headerPairs.put(JSONArray().put(name).put(value))
        val payload = JSONObject()
            .put("requestId", task.requestId)
            .put("status", response.code)
            .put("url", response.request.url.toString())
            .put("headers", headerPairs)
        synchronized(task.lock) { task.responded = true }
        settle.json(task.callId, payload.toString())

        var failure: IOException? = null
        try {
            response.body.source().use { source ->
                val chunk = ByteArray(64 * 1024)
                while (true) {
                    val n = source.read(chunk)
                    if (n < 0) break
                    synchronized(task.lock) {
                        task.body.write(chunk, 0, n)
                        if (task.streaming && task.pendingCallId != 0) {
                            val waiting = task.pendingCallId
                            task.pendingCallId = 0
                            deliverChunk(task, waiting)
                        }
                        // Enough has accumulated and nobody has read it yet: stop receiving for now
                        // and wait until it is read
                        while (task.streaming && !task.cancelled &&
                               task.body.size() >= STREAM_HIGH_WATER_MARK) {
                            task.lock.wait()
                        }
                    }
                }
            }
        } catch (e: IOException) {
            failure = e
        } catch (e: InterruptedException) {
            failure = IOException("interrupted", e)
        } catch (e: OutOfMemoryError) {
            // On a network thread: if nobody catches this the whole process crashes. Drop what has
            // accumulated and reject when the body is read
            synchronized(task.lock) {
                task.outOfMemory = true
                task.body = ByteArrayOutputStream()
            }
            failure = IOException(outOfMemoryText(e))
        }
        finish(task, failure)
    }

    // The request ended (download finished, or it failed)
    private fun finish(task: Task, error: IOException?) {
        synchronized(task.lock) {
            task.completed = true
            task.error = error
            if (!task.responded) {
                // It ended before the response headers even arrived (could not connect, timed out,
                // was canceled): reject the fetch Promise. JS never created a Response, so nobody
                // will come to release it; the record is deleted here
                if (error != null) reject(task, task.callId)
                tasks.remove(task.requestId)
                return
            }
            // It ended after the response headers arrived: the error stays in the record and is
            // handed over when the body is read
            if (task.pendingCallId != 0) {
                val waiting = task.pendingCallId
                task.pendingCallId = 0
                if (task.pendingKind == "chunk") deliverChunk(task, waiting)
                else deliverBody(task, task.pendingKind ?: "text", waiting)
            }
        }
    }

    // Must hold task.lock
    private fun reject(task: Task, callId: Int) {
        if (task.outOfMemory) {
            settle.reject(callId, "RangeError", task.error?.message ?: "out of memory")
        } else if (task.cancelled) {
            settle.reject(callId, "AbortError", "The operation was aborted")
        } else {
            settle.reject(callId, "TypeError", "Network request failed: ${task.error?.message ?: "unknown error"}")
        }
    }

    // Hands over the whole body. The heavy work (UTF-8 decoding) is done on the work thread pool.
    // Must hold task.lock
    private fun deliverBody(task: Task, kind: String, callId: Int) {
        if (task.error != null) {
            reject(task, callId)
            return
        }
        val data = try {
            task.body.toByteArray()
        } catch (e: OutOfMemoryError) {
            settle.reject(callId, "RangeError", outOfMemoryText(e))
            return
        }
        work.execute {
            // On a background thread: running out of memory crashes the whole process if nobody
            // catches it; when caught, reject
            try {
                when (kind) {
                    "text" -> settle.json(callId, JSONObject.quote(NacreBlob.decodeUtf8(data)))
                    // blob: the bytes do not enter the V8 heap; the JS side only gets a handle
                    "blob" -> settle.obj(callId, NacreBlob(data, ""))
                    else -> settle.bytes(callId, data)
                }
            } catch (e: OutOfMemoryError) {
                settle.reject(callId, "RangeError", outOfMemoryText(e))
            }
        }
    }

    // Reading in chunks: hand over all the bytes accumulated so far as one chunk. Must hold
    // task.lock. An error takes priority over the remaining bytes: after the request fails, the
    // part not yet read is no longer handed over (consistent with a Web stream dropping the queued
    // chunks when it errors)
    private fun deliverChunk(task: Task, callId: Int) {
        if (task.error != null) {
            reject(task, callId)
            return
        }
        if (task.body.size() == 0) {
            // Downloaded and fully read: null means there is no more
            settle.json(callId, "null")
            return
        }
        val chunk = task.body.toByteArray()
        task.body = ByteArrayOutputStream()
        task.lock.notifyAll()   // read; the thread reading the body resumes receiving
        settle.bytes(callId, chunk)
    }

    fun readBody(requestId: Int, kind: String, callId: Int) {
        val task = tasks[requestId]
        if (task == null) {
            settle.reject(callId, "TypeError", "this request is gone")
            return
        }
        synchronized(task.lock) {
            if (kind == "chunk") {
                // Reading in chunks. On the first call, what accumulated before (possibly already
                // the whole body) is handed over at once
                task.streaming = true
                if (task.body.size() > 0 || task.completed) deliverChunk(task, callId)
                else {
                    task.pendingCallId = callId
                    task.pendingKind = kind
                }
                return
            }
            if (task.completed) deliverBody(task, kind, callId)
            else {
                // The body is still downloading; record the call and hand it over when finished
                task.pendingCallId = callId
                task.pendingKind = kind
            }
        }
    }

    fun cancel(requestId: Int) {
        val task = tasks[requestId] ?: return
        stop(task)
    }

    private fun stop(task: Task) {
        synchronized(task.lock) {
            task.cancelled = true
            task.lock.notifyAll()   // the thread reading the body may be stopped on backpressure
        }
        task.call?.cancel()
    }

    // Nobody will read this request's content any more: the Response was collected, or its stream
    // was canceled. If someone is waiting for the next chunk, settle it here, otherwise JS would
    // wait forever
    fun release(requestId: Int) {
        val task = tasks.remove(requestId) ?: return
        synchronized(task.lock) {
            if (task.pendingCallId != 0) {
                val waiting = task.pendingCallId
                task.pendingCallId = 0
                settle.reject(waiting, "AbortError", "The operation was aborted")
            }
        }
        // Nobody wants it before the download finished: stop the download, otherwise it would
        // finish in the background and then be thrown away whole
        if (!task.completed) stop(task)
    }

    // When the runtime shuts down: stop all requests
    fun close() {
        for (task in tasks.values) stop(task)
        tasks.clear()
        work.shutdownNow()
    }

    companion object {
        // How many bytes a chunked-read request may accumulate before reading pauses; 1 MiB, same
        // as iOS
        private const val STREAM_HIGH_WATER_MARK = 1 shl 20

        // OkHttp requires a body for these methods (its own check is in an internal package and is
        // not used)
        private val METHODS_WITH_BODY = setOf("POST", "PUT", "PATCH", "PROPPATCH", "REPORT")
    }
}
