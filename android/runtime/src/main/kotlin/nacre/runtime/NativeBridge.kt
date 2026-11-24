// The layer between native objects and the engine: the identity table, reading and writing
// properties, calling methods, creating objects, subscribing to events. The engine calls in here
// through JNI (NacreJni.cpp); everything runs on the main thread.
//
// For now this is a small handwritten table with only the few classes and members the first
// vertical slice uses. bindgen will generate it later.
package nacre.runtime

import android.app.Activity
import android.content.Context
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.widget.LinearLayout
import android.widget.TextView
import org.json.JSONObject
import java.util.IdentityHashMap

// Errors such as a wrong argument type: JS throws TypeError. For other exceptions (thrown by Java
// itself) JS gets an Error whose name is the exception's class name; see errorText
internal class NacreTypeError(message: String) : RuntimeException(message)

internal class NativeBridge(
    private val activity: Activity,
    // Settling async calls (fetch, reading a Blob)
    private val settle: Settle,
    // A system callback came in; it is dispatched to JS on the next turn (it does not enter JS on
    // the spot)
    private val emitter: Emitter,
) {
    // Where events go out. Implemented in NacreRuntime: posted to the next turn on the main thread,
    // then handed to the engine
    interface Emitter {
        // Events without data (click, windowinsetschange)
        fun plain(target: Any, type: String)
        // Events carrying one JSON value. eventClass is the class JS uses to build the event
        // (MessageEvent, CloseEvent...)
        fun json(target: Any, type: String, json: String, eventClass: String)
        // Events carrying one native object (a binary message received by a WebSocket is a Blob)
        fun obj(target: Any, type: String, payload: Any, eventClass: String)
    }

    // ---- Identity table ----
    //
    // Java objects have no fixed address, so the "pointer" handed to the engine is a number issued
    // here: the same object always has the same number, so JS always gets the same wrapper. The
    // table holds objects strongly: while the JS wrapper is alive, the native object is alive (the
    // engine retains it); when the wrapper is collected, the engine releases it, this side lets go,
    // and only then can Java collect it. Same idea as iOS's "CFRetain while the wrapper is alive"
    private val ids = IdentityHashMap<Any, Long>()
    private val objects = HashMap<Long, Any>()
    private val retains = HashMap<Long, Int>()
    private var nextId = 1L

    fun intern(obj: Any): Long {
        ids[obj]?.let { return it }
        val id = nextId++
        ids[obj] = id
        objects[id] = obj
        retains[id] = 0
        return id
    }

    fun retain(id: Long) {
        retains[id]?.let { retains[id] = it + 1 }
    }

    fun release(id: Long) {
        val count = retains[id] ?: return
        if (count > 1) retains[id] = count - 1 else forget(id)
    }

    // Objects handed to the engine but not retained by it (building the wrapper failed) are cleared
    // when the main thread is idle. A normal handoff retains within the same JNI call, so by idle
    // time the count is long past 0
    fun sweep() {
        val unclaimed = retains.filterValues { it == 0 }.keys
        for (id in unclaimed) forget(id)
    }

    private fun forget(id: Long) {
        retains.remove(id)
        objects.remove(id)?.let { ids.remove(it) }
    }

    private fun obj(id: Long): Any? = objects[id]

    // JS looks up the class by this name. From most specific to most general; the first match wins
    fun className(obj: Any): String = when (obj) {
        is NacreBlob -> "Blob"
        is NacreWebSocket -> "WebSocket"
        is Activity -> "Activity"
        is TextView -> "TextView"
        is LinearLayout -> "LinearLayout"
        is ViewGroup -> "ViewGroup"
        is View -> "View"
        is Context -> "Context"
        else -> "Object"
    }

    fun classNameOf(id: Long): String = obj(id)?.let(::className) ?: ""

    // ---- Constructing objects ----

    fun construct(className: String, args: ByteArray, ptrs: LongArray): Long {
        if (className == "WebSocket") {
            // new WebSocket(url, { protocols, headers }). An invalid URL returns 0, and the JS side
            // throws TypeError
            val values = Packed.decode(args) as? List<*> ?: emptyList<Any?>()
            val url = values.getOrNull(0) as? String ?: return 0L
            return NacreWebSocket.open(url, values.getOrNull(1) as? Map<*, *>, webSocketEvents)
                ?.let(::intern) ?: 0L
        }
        val context = ptrs.getOrNull(0)?.let(::obj) as? Context
            ?: throw NacreTypeError("new $className: argument 1 must be a Context")
        val view: View = when (className) {
            "View" -> View(context)
            "LinearLayout" -> LinearLayout(context)
            "TextView" -> TextView(context)
            else -> throw NacreTypeError("Illegal constructor: $className cannot be constructed")
        }
        return intern(view)
    }

    // ---- Properties ----

    // Returns the JSON as UTF-8 bytes (not passed back to C++ as a Java string: JNI strings are
    // "modified UTF-8")
    fun readProperty(id: Long, name: String): ByteArray {
        val target = obj(id)
        val json = when {
            target is TextView && name == "text" -> JSONObject.quote(target.text.toString())
            target is NacreWebSocket && name == "readyState" -> target.readyState.toString()
            target is NacreWebSocket && name == "url" -> JSONObject.quote(target.url)
            target is NacreWebSocket && name == "protocol" -> JSONObject.quote(target.protocol)
            target is NacreWebSocket && name == "maximumMessageSize" -> target.maximumMessageSize.toString()
            target is NacreBlob && name == "size" -> target.data.size.toString()
            target is NacreBlob && name == "type" -> JSONObject.quote(target.type)
            target is Activity && name == "windowInsets" ->
                target.window.decorView.rootWindowInsets?.let(::insetsJson) ?: "null"
            target is ViewGroup && name == "childCount" -> target.childCount.toString()
            target is View && name == "paddingLeft" -> target.paddingLeft.toString()
            target is View && name == "paddingTop" -> target.paddingTop.toString()
            target is View && name == "paddingRight" -> target.paddingRight.toString()
            target is View && name == "paddingBottom" -> target.paddingBottom.toString()
            else -> "null"
        }
        return json.toByteArray(Charsets.UTF_8)
    }

    fun writeProperty(id: Long, name: String, packed: ByteArray) {
        val target = obj(id)
        val value = Packed.decode(packed)
        when {
            target is NacreWebSocket && name == "maximumMessageSize" -> {
                target.maximumMessageSize = (value as? Double)?.toInt()
                    ?: throw NacreTypeError("maximumMessageSize must be a number")
            }
            target is TextView && name == "text" -> {
                // JS has already converted it to a string per Web IDL; this side only validates
                target.text = value as? String ?: throw NacreTypeError("text must be a string")
            }
            else -> throw NacreTypeError(
                "${target?.let(::className) ?: "object"} has no writable property $name")
        }
    }

    // Class-level object property: no instance, located by name. For now only application.activity
    fun readClassObjectProperty(className: String, name: String): Long = when {
        className == "@application" && name == "activity" -> intern(activity)
        else -> 0L
    }

    // ---- Methods ----

    fun callMethod(id: Long, name: String, packed: ByteArray, ptrs: LongArray): ByteArray {
        val target = obj(id)
        when {
            target is Activity && name == "setContentView" -> target.setContentView(viewArg(ptrs, name))
            target is NacreWebSocket && name == "close" -> {
                // JS has already converted code to an integer (or null) and reason to a string (or null)
                val args = Packed.decode(packed) as? List<*> ?: emptyList<Any?>()
                target.close((args.getOrNull(0) as? Double)?.toInt(), args.getOrNull(1) as? String)
            }
            target is ViewGroup && name == "addView" -> target.addView(viewArg(ptrs, name))
            target is View && name == "setPadding" -> {
                // JS has already converted them to four integers per Web IDL; this side only
                // validates
                val args = Packed.decode(packed) as? List<*>
                val ints = args?.map { (it as? Double)?.toInt() }
                if (ints == null || ints.size != 4 || ints.any { it == null }) {
                    throw NacreTypeError("setPadding: expected 4 numbers")
                }
                target.setPadding(ints[0]!!, ints[1]!!, ints[2]!!, ints[3]!!)
            }
            else -> throw NacreTypeError(
                "${target?.let(::className) ?: "object"} has no method $name")
        }
        return NULL_JSON
    }

    // Methods that return a native object. null returns 0
    fun callObjectMethod(id: Long, name: String, packed: ByteArray, ptrs: LongArray): Long {
        val target = obj(id)
        val args = Packed.decode(packed) as? List<*> ?: emptyList<Any?>()
        return when {
            target is ViewGroup && name == "getChildAt" -> {
                // JS has already converted it to an integer per Web IDL; this side only validates
                val index = (args.getOrNull(0) as? Double)?.toInt()
                    ?: throw NacreTypeError("getChildAt: index must be a number")
                target.getChildAt(index)?.let(::intern) ?: 0L
            }
            else -> throw NacreTypeError(
                "${target?.let(::className) ?: "object"} has no method $name")
        }
    }

    private fun viewArg(ptrs: LongArray, where: String): View =
        ptrs.getOrNull(0)?.let(::obj) as? View
            ?: throw NacreTypeError("$where: argument 1 must be a View")

    // ---- Class methods (no instance; located by class name) ----

    // Class methods whose return value is not a native object. For now only the Intl group (the
    // class name NacreIntl is just an address on the bridge)
    fun callClassMethod(className: String, name: String, packed: ByteArray, ptrs: LongArray): ByteArray {
        if (className != "NacreIntl") throw NacreTypeError("$className has no class method $name")
        val args = Packed.decode(packed) as? List<*> ?: emptyList<Any?>()
        return NacreIntl.call(name, args).toByteArray(Charsets.UTF_8)
    }

    // ---- Async methods (returning a Promise) ----

    // send and ping are both "send it and wait for a result", so they are Promises on the JS side
    fun callAsync(id: Long, name: String, packed: ByteArray, ptrs: LongArray, callId: Int) {
        val target = obj(id)
        if (target is NacreWebSocket) {
            when (name) {
                "send" -> {
                    val blob = ptrs.getOrNull(0)?.let(::obj) as? NacreBlob
                    val text = (Packed.decode(packed) as? List<*>)?.getOrNull(0) as? String
                    target.send(text, blob, settle, callId)
                }
                // OkHttp has no public API to "send a ping by hand and wait for the pong", only
                // automatic periodic pings
                "ping" -> settle.reject(callId, "NotSupportedError",
                                        "ping: not supported on Android (OkHttp has no manual ping)")
                else -> settle.reject(callId, "TypeError", "WebSocket has no method $name")
            }
            return
        }
        settle.reject(callId, "TypeError", "${target?.let(::className) ?: "object"} has no method $name")
    }

    // WebSocket events: always sent, regardless of whether anyone subscribed (same as iOS)
    private val webSocketEvents = object : NacreWebSocket.Events {
        override fun plain(socket: NacreWebSocket, type: String) = emitter.plain(socket, type)
        override fun json(socket: NacreWebSocket, type: String, json: String, eventClass: String) =
            emitter.json(socket, type, json, eventClass)
        override fun blob(socket: NacreWebSocket, type: String, blob: NacreBlob, eventClass: String) =
            emitter.obj(socket, type, blob, eventClass)
    }

    // ---- Blob and fetch (core/builtin/parts/23-fetch.js) ----

    private val fetch = FetchService(settle)

    // new Blob(parts, { type }). Returns the id, to which the engine binds the Blob JS is
    // constructing
    fun createBlob(partsJson: ByteArray, buffers: Array<ByteArray?>, type: ByteArray): Long =
        intern(NacreBlob.fromParts(String(partsJson, Charsets.UTF_8), buffers, String(type, Charsets.UTF_8)))

    // Reads a Blob's contents. The bytes are already in memory, but UTF-8 decoding is CPU work, so
    // it is done in the background
    fun readObjectAsync(id: Long, kind: String, callId: Int) {
        val blob = obj(id) as? NacreBlob
        if (blob == null) {
            settle.reject(callId, "TypeError", "not a Blob")
            return
        }
        readWork.execute {
            if (kind == "text") settle.json(callId, JSONObject.quote(NacreBlob.decodeUtf8(blob.data)))
            else settle.bytes(callId, blob.data.copyOf())
        }
    }

    private val readWork = java.util.concurrent.Executors.newSingleThreadExecutor { r ->
        Thread(r, "nacre.blob.read").apply { isDaemon = true }
    }

    fun fetchStart(url: ByteArray, optionsJson: ByteArray, bodyId: Long, callId: Int): Int {
        val body = if (bodyId == 0L) null else obj(bodyId)
        if (body != null && body !is NacreBlob) {
            settle.reject(callId, "TypeError", "fetch body must be a Blob")
            return 0
        }
        return fetch.start(String(url, Charsets.UTF_8), String(optionsJson, Charsets.UTF_8),
                           body as NacreBlob?, callId)
    }

    fun fetchReadBody(requestId: Int, kind: String, callId: Int) = fetch.readBody(requestId, kind, callId)
    fun fetchCancel(requestId: Int) = fetch.cancel(requestId)
    fun fetchRelease(requestId: Int) = fetch.release(requestId)

    fun close() {
        fetch.close()
        readWork.shutdownNow()
    }

    // ---- Events ----

    // The listeners for an event type went from none to some or from some to none. A callback is
    // only installed for types native actually dispatches; an unknown name is JS's own custom event
    // and nothing is done
    fun setEventSubscription(id: Long, type: String, on: Boolean) {
        val target = obj(id)
        if (target is Activity && type == "windowinsetschange") {
            subscribeWindowInsets(target, on)
            return
        }
        val view = target as? View ?: return
        if (type != "click") return
        if (on) {
            clickableBefore[view] = view.isClickable
            // The callback receives the View itself, not an id: the JS wrapper may have been
            // collected long ago (when nothing references something on screen), so when a click
            // arrives the id is issued again and the wrapper rebuilt
            view.setOnClickListener { emitter.plain(it, "click") }
        } else {
            view.setOnClickListener(null)
            // setOnClickListener also makes the view clickable; restore it when removing
            clickableBefore.remove(view)?.let { view.isClickable = it }
        }
    }

    private val clickableBefore = IdentityHashMap<View, Boolean>()

    // ---- Window insets (safe area) ----

    // Every time the system dispatches window insets it goes through the activity's outermost view
    // first. The event is only sent when the value changed (the system dispatches the same value
    // several times); the dispatch itself is handed to its default handling unchanged, with no
    // layout decisions made for JS
    private var lastInsets: WindowInsets? = null

    private fun subscribeWindowInsets(activity: Activity, on: Boolean) {
        val decor = activity.window.decorView
        if (on) {
            lastInsets = null
            decor.setOnApplyWindowInsetsListener { v, insets ->
                if (insets != lastInsets) {
                    lastInsets = insets
                    emitter.plain(activity, "windowinsetschange")
                }
                v.onApplyWindowInsets(insets)
            }
        } else {
            decor.setOnApplyWindowInsetsListener(null)
            lastInsets = null
        }
    }

    // Each kind of inset is named after WindowInsets.Type; each is [left, top, right, bottom], in
    // pixels
    private fun insetsJson(insets: WindowInsets): String {
        val types = linkedMapOf(
            "systemBars" to WindowInsets.Type.systemBars(),
            "statusBars" to WindowInsets.Type.statusBars(),
            "navigationBars" to WindowInsets.Type.navigationBars(),
            "displayCutout" to WindowInsets.Type.displayCutout(),
            "ime" to WindowInsets.Type.ime(),
            "systemGestures" to WindowInsets.Type.systemGestures(),
            "tappableElement" to WindowInsets.Type.tappableElement(),
        )
        return types.entries.joinToString(",", "{", "}") { (name, type) ->
            val i = insets.getInsets(type)
            "\"$name\":[${i.left},${i.top},${i.right},${i.bottom}]"
        }
    }

    // Writes an exception as the message the engine understands: argument errors are a plain
    // message (JS throws TypeError); for those thrown by Java itself, "\u0001ClassName\u0001" is
    // put in front, and JS gets an Error whose name is that class name
    fun errorText(error: Throwable): ByteArray {
        val text = if (error is NacreTypeError) {
            error.message ?: "TypeError"
        } else {
            "\u0001${error.javaClass.simpleName}\u0001${error.message ?: ""}"
        }
        return text.toByteArray(Charsets.UTF_8)
    }

    companion object {
        private val NULL_JSON = "null".toByteArray(Charsets.UTF_8)
    }
}
