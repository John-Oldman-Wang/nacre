// WebSocket (core/builtin/parts/06-websocket.js). Implemented in NacreWebSocket.kt.
package nacre.runtime

import org.json.JSONObject

internal class WebSocketDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(NacreWebSocket::class.java to "WebSocket")

    // new WebSocket(url, { protocols, headers }). An invalid URL returns null, and JS throws
    // TypeError
    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? {
        val url = args.getOrNull(0) as? String ?: return null
        return NacreWebSocket.open(url, args.getOrNull(1) as? Map<*, *>, events)
    }

    override fun read(target: Any, name: String): String? {
        if (target !is NacreWebSocket) return null
        return when (name) {
            "readyState" -> target.readyState.toString()
            "url" -> JSONObject.quote(target.url)
            "protocol" -> JSONObject.quote(target.protocol)
            "maximumMessageSize" -> target.maximumMessageSize.toString()
            else -> null
        }
    }

    override fun write(target: Any, name: String, value: Any?): Boolean {
        if (target !is NacreWebSocket || name != "maximumMessageSize") return false
        target.maximumMessageSize = (value as? Double)?.toInt()
            ?: throw NacreTypeError("maximumMessageSize must be a number")
        return true
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target !is NacreWebSocket || name != "close") return null
        // JS has already converted code to an integer (or null) and reason to a string (or null)
        target.close((args.getOrNull(0) as? Double)?.toInt(), args.getOrNull(1) as? String)
        return "null"
    }

    // send and ping are both "send it and wait for a result", so they are Promises on the JS side
    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is NacreWebSocket) return false
        when (name) {
            "send" -> target.send(args.getOrNull(0) as? String, objects.getOrNull(0) as? NacreBlob,
                                  host.settle, callId)
            // OkHttp has no public API to "send a ping by hand and wait for the pong", only
            // automatic periodic pings
            "ping" -> host.settle.reject(callId, "NotSupportedError",
                                         "ping: not supported on Android (OkHttp has no manual ping)")
            else -> return false
        }
        return true
    }

    // Events are always sent, whether or not anyone subscribed (same as iOS), so there is no
    // subscribe
    private val events = object : NacreWebSocket.Events {
        override fun plain(socket: NacreWebSocket, type: String) = host.emitter.plain(socket, type)
        override fun json(socket: NacreWebSocket, type: String, json: String, eventClass: String) =
            host.emitter.json(socket, type, json, eventClass)
        override fun blob(socket: NacreWebSocket, type: String, blob: NacreBlob, eventClass: String) =
            host.emitter.obj(socket, type, blob, eventClass)
    }
}
