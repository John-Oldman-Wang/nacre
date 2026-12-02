// WebSocket on the native side: underneath is OkHttp's WebSocket, on top is the Web WebSocket
// provided by core/builtin/parts/06-websocket.js. Behavior follows iOS's NacreWebSocket.mm.
//
// Like iOS, it has headers beyond the Web (the browser constructor cannot pass them, and
// Authorization is a must in real apps). iOS also has a protocol-level ping, which Android cannot
// provide: OkHttp has no public API to "send a ping by hand and wait for the pong" (only automatic
// periodic pings), so ping() is rejected with NotSupportedError.
//
// OkHttp's callbacks run on its own threads. **State is only changed on the main thread**: JS reads
// readyState and calls close() on the main thread. If the callbacks changed state directly, calling
// close() right after the handshake completed but before open reached JS would still deliver open
// to JS afterwards; so state changes and the events they produce are posted to the main thread
// together, where the state at that moment decides whether to still send them. Messages do not
// change state and still go straight to events.
package nacre.runtime

import android.os.Handler
import android.os.Looper
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import okio.ByteString
import okio.ByteString.Companion.toByteString
import org.json.JSONObject

internal class NacreWebSocket private constructor(val url: String) {
    // 0 connecting / 1 open / 2 closing / 3 closed. Not the same as OkHttp's internal state;
    // tracked separately
    @Volatile var readyState = 0
        private set
    @Volatile var protocol = ""
        private set
    // Maximum bytes per message; receiving a larger one fails (disconnects). Default 1 MiB, same as
    // the iOS system default
    @Volatile var maximumMessageSize = 1 shl 20

    private lateinit var socket: WebSocket
    @Volatile private var failure: String? = null

    // Close. Calling it while already closing or closed is a no-op, consistent with the Web. code
    // defaults to 1000. OkHttp throws IllegalArgumentException for an invalid close code, which is
    // handed to JS
    fun close(code: Int?, reason: String?) {
        if (readyState >= 2) return
        socket.close(code ?: 1000, reason)
        readyState = 2
    }

    // Sends one message. Only strings and Blobs are accepted (ArrayBuffers and typed arrays are
    // wrapped as Blobs on the JS side). OkHttp only has "put into the send queue", with no "has
    // been sent" callback, so being queued counts as sent
    fun send(text: String?, blob: NacreBlob?, settle: Settle, callId: Int) {
        if (readyState != 1) {
            settle.reject(callId, "InvalidStateError", "send: the socket is not open")
            return
        }
        val queued = when {
            blob != null -> socket.send(blob.data.toByteString())
            text != null -> socket.send(text)
            else -> {
                settle.reject(callId, "TypeError", "send: expects a string or a Blob")
                return
            }
        }
        if (queued) settle.json(callId, "true")
        else settle.reject(callId, "NetworkError", "send: the socket is closing or its send queue is full")
    }

    // Where events go out. They are posted to the main thread before dispatch; this only hands them
    // over
    interface Events {
        fun plain(socket: NacreWebSocket, type: String)
        fun json(socket: NacreWebSocket, type: String, json: String, eventClass: String)
        fun blob(socket: NacreWebSocket, type: String, blob: NacreBlob, eventClass: String)
    }

    private inner class Listener(private val events: Events) : WebSocketListener() {
        private val main = Handler(Looper.getMainLooper())

        override fun onOpen(webSocket: WebSocket, response: Response) {
            val chosen = response.header("Sec-WebSocket-Protocol") ?: ""
            main.post {
                // JS has already called close() (CLOSING): following the Web, open is no longer
                // reported; close is sent by the closing callback
                if (readyState != 0) return@post
                readyState = 1
                protocol = chosen
                events.plain(this@NacreWebSocket, "open")
            }
        }

        override fun onMessage(webSocket: WebSocket, text: String) {
            if (tooBig(text.toByteArray(Charsets.UTF_8).size)) return
            events.json(this@NacreWebSocket, "message", JSONObject.quote(text), "MessageEvent")
        }

        override fun onMessage(webSocket: WebSocket, bytes: ByteString) {
            if (tooBig(bytes.size)) return
            // Binary data is given as a Blob, so the bytes never enter the V8 heap; same path as
            // fetch's blob()
            events.blob(this@NacreWebSocket, "message", NacreBlob(bytes.toByteArray(), ""), "MessageEvent")
        }

        // The peer says it is closing: reply with a close frame and wait for onClosed
        override fun onClosing(webSocket: WebSocket, code: Int, reason: String) {
            main.post { if (readyState < 2) readyState = 2 }
            webSocket.close(code, null)
        }

        override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
            main.post {
                if (readyState == 3) return@post   // close has already been reported; report it only once
                readyState = 3
                val payload = JSONObject().put("code", code).put("reason", reason).put("wasClean", true)
                events.json(this@NacreWebSocket, "close", payload.toString(), "CloseEvent")
            }
        }

        // Handshake failures, dropped connections and oversized messages all end up here; onClosed
        // will not come then
        override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
            val message = failure ?: t.message ?: "websocket failed"
            main.post {
                if (readyState == 3) return@post
                readyState = 3
                events.json(this@NacreWebSocket, "error", JSONObject.quote(message), "ErrorEvent")
                // 1006 is "abnormal closure": RFC 6455 says it may only be generated by the
                // endpoint itself and never appears on the wire
                val payload = JSONObject().put("code", 1006).put("reason", "").put("wasClean", false)
                events.json(this@NacreWebSocket, "close", payload.toString(), "CloseEvent")
            }
        }

        // Larger than maximumMessageSize: disconnect; as on iOS, receiving fails and error plus a
        // 1006 close are sent
        private fun tooBig(size: Int): Boolean {
            if (size <= maximumMessageSize) return false
            failure = "message of $size bytes exceeds maximumMessageSize ($maximumMessageSize)"
            socket.cancel()
            return true
        }
    }

    companion object {
        // new WebSocket(url, { protocols, headers }). An invalid URL (OkHttp only accepts ws, wss,
        // http, https) returns null, and JS throws TypeError
        fun open(url: String, options: Map<*, *>?, events: Events): NacreWebSocket? {
            val builder = try {
                Request.Builder().url(url)
            } catch (_: IllegalArgumentException) {
                return null
            }
            (options?.get("headers") as? Map<*, *>)?.forEach { (key, value) ->
                if (key is String && value is String) builder.header(key, value)
            }
            val protocols = (options?.get("protocols") as? List<*>)?.filterIsInstance<String>().orEmpty()
            if (protocols.isNotEmpty()) builder.header("Sec-WebSocket-Protocol", protocols.joinToString(", "))
            val ws = NacreWebSocket(url)
            ws.socket = Network.client.newWebSocket(builder.build(), ws.Listener(events))
            return ws
        }
    }
}
