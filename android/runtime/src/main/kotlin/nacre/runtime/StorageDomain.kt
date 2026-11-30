// Local storage: application.storage, class SharedPreferences. The JS side is in
// builtin/parts/41-storage.js.
//
// Uses a file of the runtime's own (nacre.xml), not shared with the default one native code uses:
// every value is JSON text encoded by JS, stored with putString; on read it is handed back as is
// and parsed by JS. Values native code writes into the default file have all kinds of types, and
// mixed together JS could not read them back.
//
// set uses apply(): memory is changed first, so an immediate read sees it; writing to disk happens
// in the background. change follows OnSharedPreferenceChangeListener: notified for changes by
// anyone in this process, not notified when the value did not change; when cleared, key is null
// (Android 11 and later). The listener is called on the main thread, and is deferred again to the
// next turn for dispatch here. SharedPreferences only holds listeners weakly, so the listener is a
// field of this domain.
package nacre.runtime

import android.app.Application
import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject

internal class StorageDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        SharedPreferences::class.java to "SharedPreferences",
        // application.storage is taken from the App itself, so the App's members ask here too
        Application::class.java to "Application",
    )

    private val prefs: SharedPreferences by lazy {
        host.app.getSharedPreferences(FILE, Context.MODE_PRIVATE)
    }

    private val listener = SharedPreferences.OnSharedPreferenceChangeListener { target, key ->
        val payload = JSONObject().put("key", key ?: JSONObject.NULL)
        host.emitter.json(target, "change", payload.toString(), "SharedPreferencesChangeEvent")
    }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Application && name == "storage") return prefs
        return NOT_MINE
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target !is SharedPreferences) return null
        return when (name) {
            // Returns the stored JSON text itself (as a string), which JS then parses; null if
            // absent
            "get" -> stored(target, key(args, name))?.let { JSONObject.quote(it) } ?: "null"
            "set" -> {
                val json = args.getOrNull(1) as? String ?: throw NacreTypeError("set: value must be JSON text")
                target.edit().putString(key(args, name), json).apply()
                "null"
            }
            "remove" -> { target.edit().remove(key(args, name)).apply(); "null" }
            "has" -> target.contains(key(args, name)).toString()
            "keys" -> JSONArray(target.all.keys).toString()
            "clear" -> { target.edit().clear().apply(); "null" }
            else -> null
        }
    }

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (target !is SharedPreferences || type != "change") return false
        if (on) target.registerOnSharedPreferenceChangeListener(listener)
        else target.unregisterOnSharedPreferenceChangeListener(listener)
        return true
    }

    // This file only contains strings written by JS. If some other type is there (someone wrote to
    // it bypassing the runtime), it is encoded as JSON and returned
    private fun stored(target: SharedPreferences, key: String): String? = try {
        target.getString(key, null)
    } catch (_: ClassCastException) {
        target.all[key]?.let { JSONObject.wrap(it)?.toString() }
    }

    private fun key(args: List<*>, what: String): String =
        args.getOrNull(0) as? String ?: throw NacreTypeError("$what: key must be a string")

    companion object {
        const val FILE = "nacre"
    }
}
