// Receiving rich content (Android 12 and later): View's receiveContentMimeTypes, the
// receivecontent event and performReceiveContent(); and application.contentResolver (every
// version), which reads the content:// addresses such content comes as. The JS side is in
// builtin/parts/56-receive-content.js.
//
// - Writing a non-empty receiveContentMimeTypes installs one shared OnReceiveContentListener on the
//   view (an empty list removes it). When the system hands the view content, the listener
//   dispatches the internal event @receivecontent synchronously; JS dispatches the public
//   receivecontent and, within the same dispatch, calls @remaining with what the listener left
//   (the same content, none, or another ClipData). What is left goes on to the view's own handling.
// - ContentInfo only exists from API 31: everything that touches it is only reached there (JS
//   defines the View members only from 31).
// - contentResolver.read opens the address on a background thread. Errors resolve with
//   {"@error": {...}} like the file system's: NotFoundError, NotAllowedError, with the Java
//   exception's class name for the cause.
//
// The View and Application classes are registered by other domains too; they are registered again
// here (same JS class names) so that NativeBridge also asks this domain about their members.
package nacre.runtime

import android.app.Application
import android.content.ClipData
import android.content.ContentResolver
import android.net.Uri
import android.os.Build
import android.view.ContentInfo
import android.view.OnReceiveContentListener
import android.view.View
import androidx.annotation.RequiresApi
import org.json.JSONObject
import java.io.FileNotFoundException
import java.util.IdentityHashMap
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

internal class ReceiveContentDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        View::class.java to "View",
        Application::class.java to "Application",
        ContentResolver::class.java to "ContentResolver",
    )

    // ContentInfo.SOURCE_* (plain int constants, inlined: safe to name on API 30)
    private val sources = EnumTable(
        "app" to ContentInfo.SOURCE_APP,
        "clipboard" to ContentInfo.SOURCE_CLIPBOARD,
        "inputMethod" to ContentInfo.SOURCE_INPUT_METHOD,
        "dragAndDrop" to ContentInfo.SOURCE_DRAG_AND_DROP,
        "autofill" to ContentInfo.SOURCE_AUTOFILL,
        "processText" to ContentInfo.SOURCE_PROCESS_TEXT)

    override val enums: Map<String, EnumTable<*>> = mapOf("receiveContentSource" to sources)

    // Reading content can take long (a file from another App, a network-backed provider)
    private val readers: ExecutorService = Executors.newFixedThreadPool(2) { r ->
        Thread(r, "nacre.content.read").apply { isDaemon = true }
    }

    override fun close() {
        readers.shutdownNow()
    }

    private val receiver: Receiver? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) Receiver() else null

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Application && name == "contentResolver") return host.app.contentResolver
        return NOT_MINE
    }

    override fun write(target: Any, name: String, value: Any?): Boolean {
        if (target !is View || name != "receiveContentMimeTypes") return false
        val r = receiver ?: throw NacreTypeError("$name: needs Android 12 or later")
        val list = value as? List<*> ?: throw NacreTypeError("$name: expected an array of strings")
        r.setTypes(target, list.map { it as? String ?: throw NacreTypeError("$name: expected an array of strings") })
        return true
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target is ContentResolver && name == "getType") {
            val uri = args.getOrNull(0) as? String ?: throw NacreTypeError("getType: expected a string")
            return target.getType(Uri.parse(uri))?.let(JSONObject::quote) ?: "null"
        }
        if (target !is View) return null
        val r = receiver ?: return null
        return when (name) {
            // [clip payload, source, isPlainTextRequested, linkUri]; returns what is left, or null
            "performReceiveContent" -> r.perform(target, args)
            // [kind, clip payload]: what the receivecontent listeners left
            "@remaining" -> {
                r.answer(target, args)
                "null"
            }
            else -> null
        }
    }

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is ContentResolver || name != "read") return false
        val text = args.getOrNull(0) as? String
        if (text == null) {
            host.settle.reject(callId, "TypeError", "read: expected a string")
            return true
        }
        readers.execute {
            val uri = Uri.parse(text)
            try {
                val bytes = target.openInputStream(uri)?.use { it.readBytes() }
                    ?: throw FileNotFoundException("the provider gave nothing for $text")
                host.settle.obj(callId, NacreBlob(bytes, target.getType(uri) ?: ""))
            } catch (e: OutOfMemoryError) {
                host.settle.reject(callId, "RangeError", outOfMemoryText(e))
            } catch (e: Throwable) {
                host.settle.json(callId, failure(text, e).toString())
            }
        }
        return true
    }

    // Java exception -> Web DOMException name
    private fun failure(uri: String, e: Throwable): JSONObject {
        val name = when (e) {
            is FileNotFoundException -> "NotFoundError"
            is SecurityException -> "NotAllowedError"
            else -> "NotReadableError"
        }
        val phrase = when (name) {
            "NotFoundError" -> "there is nothing at this address"
            "NotAllowedError" -> "this App may not read it"
            else -> "it could not be read"
        }
        val error = JSONObject()
            .put("name", name)
            .put("message", "read: $phrase: $uri")
            .put("exception", e.javaClass.simpleName)
            .put("detail", e.message ?: "")
        return JSONObject().put("@error", error)
    }

    // ---- Android 12 and later ----

    @RequiresApi(Build.VERSION_CODES.S)
    private inner class Receiver {
        // What JS answered during the dispatch, per view (a listener may hand content to another
        // view, so the dispatches can nest)
        private inner class Answer {
            var kind: String? = null
            var clip: ClipData? = null
        }
        private val answers = IdentityHashMap<View, Answer>()

        private val listener = OnReceiveContentListener { view, payload -> receive(view, payload) }

        fun setTypes(view: View, types: List<String>) {
            if (types.isEmpty()) view.setOnReceiveContentListener(null, null)
            else view.setOnReceiveContentListener(types.toTypedArray(), listener)
        }

        private fun receive(view: View, payload: ContentInfo): ContentInfo? {
            val detail = JSONObject()
                .put("clip", clipJson(payload.clip))
                .put("source", sources.name(payload.source) ?: "app")
                .put("isPlainTextRequested", payload.flags and ContentInfo.FLAG_CONVERT_TO_PLAIN_TEXT != 0)
                .put("linkUri", payload.linkUri?.toString() ?: JSONObject.NULL)
            val answer = Answer()
            val outer = answers.put(view, answer)
            try {
                host.emitter.jsonNow(view, "@receivecontent", "{\"detail\":$detail}", "CustomEvent", false)
            } finally {
                if (outer != null) answers[view] = outer else answers.remove(view)
            }
            return when (answer.kind) {
                "none" -> null
                "clip" -> ContentInfo.Builder(payload).setClip(answer.clip!!).build()
                // Nobody answered (no JS listeners, or the wrapper is gone): pass it all on
                else -> payload
            }
        }

        fun answer(view: View, args: List<*>) {
            val answer = answers[view] ?: return
            val kind = args.getOrNull(0) as? String ?: throw NacreTypeError("@remaining: expected a kind")
            answer.clip = if (kind == "clip") clipOf(args.getOrNull(1), "remaining") else null
            answer.kind = kind
        }

        fun perform(view: View, args: List<*>): String {
            val clip = clipOf(args.getOrNull(0), "performReceiveContent")
            val source = sources.forArgument("source", args.getOrNull(1))
            val plain = args.getOrNull(2) as? Boolean ?: false
            val link = (args.getOrNull(3) as? String)?.let(Uri::parse)
            val info = ContentInfo.Builder(clip, source)
                .setFlags(if (plain) ContentInfo.FLAG_CONVERT_TO_PLAIN_TEXT else 0)
                .setLinkUri(link)
                .build()
            return view.performReceiveContent(info)?.let { clipJson(it.clip).toString() } ?: "null"
        }
    }
}
