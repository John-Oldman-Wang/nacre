// The clipboard: ClipboardManager (application.clipboardManager). ClipData and ClipDescription are
// values on the JS side (builtin/parts/46-clipboard.js): what is on the clipboard comes over as
// JSON, and what JS puts on it comes in as a plain map.
//
// Reading primaryClip fetches the content: from Android 12, when the content came from another app
// the system shows "pasted from your clipboard"; when the App does not have focus Java returns null.
// primaryClipDescription does not fetch the content.
package nacre.runtime

import android.app.Application
import android.content.ClipData
import android.content.ClipDescription
import android.content.ClipboardManager
import android.net.Uri
import android.os.Build
import android.os.PersistableBundle
import org.json.JSONArray
import org.json.JSONObject

internal class ClipboardDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        ClipboardManager::class.java to "ClipboardManager",
        // application.clipboardManager is taken from the App itself
        Application::class.java to "Application",
    )

    // One per process (a system service, not tied to an activity)
    private val manager: ClipboardManager by lazy {
        host.app.getSystemService(ClipboardManager::class.java)
    }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Application && name == "clipboardManager") return manager
        return NOT_MINE
    }

    // ---- Reading ----

    override fun read(target: Any, name: String): String? {
        val manager = target as? ClipboardManager ?: return null
        return when (name) {
            "primaryClip" -> manager.primaryClip?.let { clipJson(it).toString() } ?: "null"
            "primaryClipDescription" -> manager.primaryClipDescription?.let { descriptionJson(it).toString() } ?: "null"
            else -> null
        }
    }

    // ---- Writing ----

    // value: null clears; otherwise { label, mimeTypes, isSensitive, items: [{ text, htmlText, uri }] },
    // already checked and converted by JS
    override fun write(target: Any, name: String, value: Any?): Boolean {
        val manager = target as? ClipboardManager ?: return false
        if (name != "primaryClip") return false
        if (value == null) {
            manager.clearPrimaryClip()
            return true
        }
        val clip = clipOf(value, name)
        manager.setPrimaryClip(clip)
        return true
    }

    // ---- Events ----

    private val changeListener = ClipboardManager.OnPrimaryClipChangedListener {
        host.emitter.plain(manager, "primaryclipchange")
    }

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val manager = target as? ClipboardManager ?: return false
        if (type != "primaryclipchange") return false
        if (on) manager.addPrimaryClipChangedListener(changeListener)
        else manager.removePrimaryClipChangedListener(changeListener)
        return true
    }

    override fun close() {
        manager.removePrimaryClipChangedListener(changeListener)
    }
}

// ---- ClipData to and from JS (also used by ReceiveContentDomain) ----

internal fun descriptionJson(d: ClipDescription): JSONObject {
    val types = JSONArray()
    for (i in 0 until d.mimeTypeCount) types.put(d.getMimeType(i))
    val extras = d.extras
    // getTimestamp is in the System.currentTimeMillis time base; 0 when it was never put on the
    // clipboard
    val timestamp = d.timestamp
    return JSONObject()
        .put("label", d.label?.toString() ?: JSONObject.NULL)
        .put("mimeTypes", types)
        .put("timestamp", if (timestamp > 0) timestamp else JSONObject.NULL)
        .put("isStyledText", if (Build.VERSION.SDK_INT >= 31) d.isStyledText else JSONObject.NULL)
        .put("isSensitive", extras?.getBoolean(EXTRA_IS_SENSITIVE, false) ?: false)
        .put("isRemoteDevice", extras?.getBoolean(EXTRA_IS_REMOTE_DEVICE, false) ?: false)
}

internal fun clipJson(clip: ClipData): JSONObject {
    val items = JSONArray()
    for (i in 0 until clip.itemCount) {
        val item = clip.getItemAt(i)
        items.put(
            JSONObject()
                .put("text", item.text?.toString() ?: JSONObject.NULL)
                .put("htmlText", item.htmlText ?: JSONObject.NULL)
                .put("uri", item.uri?.toString() ?: JSONObject.NULL),
        )
    }
    return descriptionJson(clip.description).put("items", items)
}

// A ClipData from what JS's payloadOf gives: { label, mimeTypes, isSensitive, items: [{ text,
// htmlText, uri }] }, already checked and converted by JS
internal fun clipOf(value: Any?, what: String): ClipData {
    val map = value as? Map<*, *> ?: throw NacreTypeError("$what: expected a ClipData")
    val label = map["label"] as String?
    val types = (map["mimeTypes"] as? List<*> ?: throw NacreTypeError("$what: mimeTypes missing"))
        .map { it as String }.toTypedArray()
    val items = (map["items"] as? List<*>)?.map { itemOf(it, what) }
    if (items.isNullOrEmpty()) throw NacreTypeError("$what: a ClipData needs at least one item")
    val description = ClipDescription(label, types)
    if (map["isSensitive"] == true) {
        description.extras = PersistableBundle().apply { putBoolean(EXTRA_IS_SENSITIVE, true) }
    }
    val clip = ClipData(description, items[0])
    for (i in 1 until items.size) clip.addItem(items[i])
    return clip
}

private fun itemOf(raw: Any?, what: String): ClipData.Item {
    val m = raw as? Map<*, *> ?: throw NacreTypeError("$what: each item must be an object")
    val uri = (m["uri"] as String?)?.let(Uri::parse)
    return ClipData.Item(m["text"] as String?, m["htmlText"] as String?, null, uri)
}

// ClipDescription.EXTRA_IS_SENSITIVE (Android 13) and EXTRA_IS_REMOTE_DEVICE (Android 14), written
// out so that older systems can set and read them too (the keys are plain strings; the system only
// acts on them from those versions)
private const val EXTRA_IS_SENSITIVE = "android.content.extra.IS_SENSITIVE"
private const val EXTRA_IS_REMOTE_DEVICE = "android.content.extra.IS_REMOTE_DEVICE"
