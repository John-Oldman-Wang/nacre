// The App layer: application's package info, openURL(), trimmemory; the activity lifecycle, back,
// configuration, being opened by a link. The JS side is in builtin/parts/33-app.js.
//
// These are all capabilities from AndroidX's ComponentActivity (Lifecycle,
// OnBackPressedDispatcher, listeners for configuration changes and new intents), so the host shell
// must inherit from it. It only tells JS what happened in the system and makes no decisions for JS:
// whether to handle the back key is written by JS into handlesBack in advance, and native answers
// accordingly.
package nacre.runtime

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ComponentCallbacks2
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.view.View
import androidx.activity.BackEventCompat
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.util.Consumer
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import org.json.JSONArray
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.util.WeakHashMap

internal class AppDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(Activity::class.java to "Activity")

    // There may be several activities at once, or none at all (the runtime lives and dies with the
    // App), so this group's state is stored per activity. Keys are weak references, and Page only
    // holds the activity weakly too: once the activity is destroyed and JS no longer holds it, the
    // entry goes away with it
    private val pages = WeakHashMap<Activity, Page>()

    private fun componentOf(target: Activity): ComponentActivity = target as? ComponentActivity
        ?: throw NacreTypeError("the activity must extend androidx.activity.ComponentActivity")

    private fun pageOf(target: Activity): Page = pages.getOrPut(target) { Page(componentOf(target)) }

    private inner class Page(activity: ComponentActivity) {
        private val ref = WeakReference(activity)

        // Events native really sends: only sent when someone subscribed
        val subscribed = mutableSetOf<String>()

        fun emit(type: String) {
            val a = ref.get() ?: return
            if (type in subscribed) host.emitter.plain(a, type)
        }

        // ---- Back: handlesBack is whether this callback is enabled ----
        //
        // The system needs to know whether the App handles back before the gesture starts (the
        // predictive back animation is chosen up front), so it cannot wait for JS to answer on the
        // spot; JS sets it in advance. Disabled by default: the system handles back its own way
        val backCallback = object : OnBackPressedCallback(false) {
            override fun handleOnBackStarted(backEvent: BackEventCompat) = emitBack("backstart", backEvent)
            override fun handleOnBackProgressed(backEvent: BackEventCompat) = emitBack("backprogress", backEvent)
            override fun handleOnBackPressed() = emit("back")
            override fun handleOnBackCancelled() = emit("backcancel")
        }
        var backCallbackAdded = false

        private fun emitBack(type: String, e: BackEventCompat) {
            if (type !in subscribed) return
            val edge = when (e.swipeEdge) {
                BackEventCompat.EDGE_LEFT -> "left"
                BackEventCompat.EDGE_RIGHT -> "right"
                else -> "none"
            }
            val json = JSONObject()
                .put("progress", e.progress.toString().toDouble())
                .put("touchX", e.touchX.toString().toDouble())
                .put("touchY", e.touchY.toString().toDouble())
                .put("swipeEdge", edge)
            val a = ref.get() ?: return
            host.emitter.json(a, type, json.toString(), "BackEvent")
        }

        // ---- Lifecycle ----

        // addObserver immediately replays events that already happened to a new observer; those are
        // not "happening now", so they are not sent
        var addingObserver = false
        val lifecycleObserver = LifecycleEventObserver { _, event ->
            if (!addingObserver) lifecycleEvents[event]?.let(::emit)
        }

        // ---- Configuration changes, new intents, memory warnings ----

        val configurationListener = Consumer<Configuration> { emit("configurationchange") }

        val newIntentListener = Consumer<Intent> { intent ->
            val url = intent.data?.toString() ?: return@Consumer
            val a = ref.get()
            if (a != null && "openurl" in subscribed) {
                host.emitter.json(a, "openurl", JSONObject().put("url", url).toString(), "OpenURLEvent")
            }
        }

        // Memory warnings concern the whole App, and JS puts them on application; application has no
        // native object, so they are dispatched on the activity under an internal name, and 33-app.js
        // forwards them
        val trimMemoryListener = Consumer<Int> { level ->
            val a = ref.get()
            if (a != null && TRIM_EVENT in subscribed) {
                host.emitter.json(a, TRIM_EVENT, JSONObject().put("level", trimLevelName(level)).toString(),
                                  "TrimMemoryEvent")
            }
        }

        fun close() {
            backCallback.remove()
            ref.get()?.let { a ->
                a.lifecycle.removeObserver(lifecycleObserver)
                a.removeOnConfigurationChangedListener(configurationListener)
                a.removeOnNewIntentListener(newIntentListener)
                a.removeOnTrimMemoryListener(trimMemoryListener)
            }
            subscribed.clear()
        }
    }

    override fun read(target: Any, name: String): String? {
        if (target !is Activity) return null
        return when (name) {
            "lifecycleState" -> JSONObject.quote(componentOf(target).lifecycle.currentState.name.lowercase())
            "launchURL" -> target.intent?.data?.toString()?.let(JSONObject::quote) ?: "null"
            "configuration" -> configurationJson(target.resources.configuration)
            "handlesBack" -> pageOf(target).backCallback.isEnabled.toString()
            else -> null
        }
    }

    override fun write(target: Any, name: String, value: Any?): Boolean {
        if (target !is Activity || name != "handlesBack") return false
        if (value !is Boolean) throw NacreTypeError("handlesBack: expected a boolean")
        val page = pageOf(target)
        if (!page.backCallbackAdded) {
            componentOf(target).onBackPressedDispatcher.addCallback(page.backCallback)
            page.backCallbackAdded = true
        }
        page.backCallback.isEnabled = value
        return true
    }

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is Activity || name != "openURL") return false
        val url = args.getOrNull(0) as? String ?: throw NacreTypeError("openURL: expected a string")
        // The opened App goes into its own task instead of stacking on this App's activities
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        val opened = try {
            target.startActivity(intent)
            true
        } catch (e: ActivityNotFoundException) {
            false
        } catch (e: SecurityException) {
            false
        }
        host.settle.json(callId, opened.toString())
        return true
    }

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (target !is Activity) return false
        val a = componentOf(target)
        val page = pageOf(target)
        val subscribed = page.subscribed
        when (type) {
            "start", "resume", "pause", "stop" -> {
                val before = subscribed.any { it in lifecycleEvents.values }
                if (on) subscribed += type else subscribed -= type
                val after = subscribed.any { it in lifecycleEvents.values }
                if (!before && after) {
                    page.addingObserver = true
                    try { a.lifecycle.addObserver(page.lifecycleObserver) } finally { page.addingObserver = false }
                } else if (before && !after) {
                    a.lifecycle.removeObserver(page.lifecycleObserver)
                }
            }
            "back", "backstart", "backprogress", "backcancel" -> {
                if (on) subscribed += type else subscribed -= type
            }
            "configurationchange" -> {
                if (on) a.addOnConfigurationChangedListener(page.configurationListener)
                else a.removeOnConfigurationChangedListener(page.configurationListener)
                if (on) subscribed += type else subscribed -= type
            }
            "openurl" -> {
                if (on) a.addOnNewIntentListener(page.newIntentListener)
                else a.removeOnNewIntentListener(page.newIntentListener)
                if (on) subscribed += type else subscribed -= type
            }
            TRIM_EVENT -> {
                if (on) a.addOnTrimMemoryListener(page.trimMemoryListener)
                else a.removeOnTrimMemoryListener(page.trimMemoryListener)
                if (on) subscribed += type else subscribed -= type
            }
            else -> return false
        }
        return true
    }

    // Package info: application has no native object, so it goes through a class-level call (the
    // class name @application is only an address on the bridge)
    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? {
        if (className != "@application" || name != "packageInfo") return null
        val app = host.app
        val info = app.packageManager.getPackageInfo(app.packageName, 0)
        return JSONObject()
            .put("packageName", app.packageName)
            .put("versionName", info.versionName ?: JSONObject.NULL)
            .put("versionCode", info.longVersionCode)
            .toString()
    }

    override fun close() {
        for (page in pages.values) page.close()
        pages.clear()
    }

    private fun configurationJson(c: Configuration): String {
        val orientation = when (c.orientation) {
            Configuration.ORIENTATION_PORTRAIT -> "portrait"
            Configuration.ORIENTATION_LANDSCAPE -> "landscape"
            else -> "undefined"
        }
        val tags = c.locales.toLanguageTags()
        val locales = JSONArray()
        if (tags.isNotEmpty()) tags.split(',').forEach { locales.put(it) }
        return JSONObject()
            .put("orientation", orientation)
            .put("screenWidthDp", c.screenWidthDp)
            .put("screenHeightDp", c.screenHeightDp)
            .put("smallestScreenWidthDp", c.smallestScreenWidthDp)
            .put("densityDpi", c.densityDpi)
            // Converting a Float straight to Double brings a tail like 1.149999976; convert it the way
            // it is written
            .put("fontScale", c.fontScale.toString().toDouble())
            .put("isNightModeActive", c.isNightModeActive)
            .put("locales", locales)
            .put("layoutDirection", if (c.layoutDirection == View.LAYOUT_DIRECTION_RTL) "rtl" else "ltr")
            .toString()
    }

    companion object {
        private const val TRIM_EVENT = "@trimmemory"

        private val lifecycleEvents = mapOf(
            Lifecycle.Event.ON_START to "start",
            Lifecycle.Event.ON_RESUME to "resume",
            Lifecycle.Event.ON_PAUSE to "pause",
            Lifecycle.Event.ON_STOP to "stop",
        )

        // Constants without the TRIM_MEMORY_ prefix, first letter lowercase. Levels the system adds
        // later are mapped to the band they fall into
        @Suppress("DEPRECATION")
        fun trimLevelName(level: Int): String = when {
            level >= ComponentCallbacks2.TRIM_MEMORY_COMPLETE -> "complete"
            level >= ComponentCallbacks2.TRIM_MEMORY_MODERATE -> "moderate"
            level >= ComponentCallbacks2.TRIM_MEMORY_BACKGROUND -> "background"
            level >= ComponentCallbacks2.TRIM_MEMORY_UI_HIDDEN -> "uiHidden"
            level >= ComponentCallbacks2.TRIM_MEMORY_RUNNING_CRITICAL -> "runningCritical"
            level >= ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW -> "runningLow"
            else -> "runningModerate"
        }
    }
}
