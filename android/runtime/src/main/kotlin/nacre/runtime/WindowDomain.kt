// The activity's window: orientation, secure window, brightness, split screen, window focus, the
// screenshot in the recent apps, which sound the volume keys change, closing the activity, moving it
// to the back and reporting it fully drawn; the system bars (activity.windowInsetsController); keeping the screen
// on (View.keepScreenOn). The JS side is in builtin/parts/48-window.js.
//
// Window settings are properties on the activity, as activity.softInputAdjust is: there is no
// Window object in JS. The Activity and View classes are registered by other domains too; they are
// registered again here (same JS class names) so that NativeBridge also asks this domain about
// their members. JS has already checked types, names and ranges on the spot; this side only
// validates. Once an activity is destroyed JS keeps the values itself and calls nothing here.
package nacre.runtime

import android.app.Activity
import android.content.pm.ActivityInfo
import android.media.AudioManager
import android.os.Build
import android.view.View
import android.view.ViewTreeObserver
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.core.app.MultiWindowModeChangedInfo
import androidx.core.util.Consumer
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.util.WeakHashMap

// What JS sees as activity.windowInsetsController: one per activity. The window's controller is
// reached through the activity each time, and the activity is held weakly, so this object does not
// keep a destroyed activity alive
internal class NacreWindowInsetsController(activity: Activity) {
    private val ref = WeakReference(activity)

    val controller: WindowInsetsController
        get() = ref.get()?.window?.insetsController
            ?: throw NacreTypeError("the activity's window is gone")
}

internal class WindowDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Activity::class.java to "Activity",
        View::class.java to "View",
        NacreWindowInsetsController::class.java to "WindowInsetsController",
    )

    // ---- Enums ----

    // ActivityInfo.SCREEN_ORIENTATION_*
    private val orientations = EnumTable(
        "unspecified" to ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED,
        "landscape" to ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE,
        "portrait" to ActivityInfo.SCREEN_ORIENTATION_PORTRAIT,
        "user" to ActivityInfo.SCREEN_ORIENTATION_USER,
        "behind" to ActivityInfo.SCREEN_ORIENTATION_BEHIND,
        "sensor" to ActivityInfo.SCREEN_ORIENTATION_SENSOR,
        "nosensor" to ActivityInfo.SCREEN_ORIENTATION_NOSENSOR,
        "sensorLandscape" to ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE,
        "sensorPortrait" to ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT,
        "reverseLandscape" to ActivityInfo.SCREEN_ORIENTATION_REVERSE_LANDSCAPE,
        "reversePortrait" to ActivityInfo.SCREEN_ORIENTATION_REVERSE_PORTRAIT,
        "fullSensor" to ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR,
        "userLandscape" to ActivityInfo.SCREEN_ORIENTATION_USER_LANDSCAPE,
        "userPortrait" to ActivityInfo.SCREEN_ORIENTATION_USER_PORTRAIT,
        "fullUser" to ActivityInfo.SCREEN_ORIENTATION_FULL_USER,
        "locked" to ActivityInfo.SCREEN_ORIENTATION_LOCKED,
    )

    // WindowInsetsController.BEHAVIOR_*. showBarsByTouch (0) is the starting value on Android 11 and
    // has no effect of its own from Android 12 (deprecated there); the deprecated
    // BEHAVIOR_SHOW_BARS_BY_SWIPE has the same value as default (1) and is not a separate name
    @Suppress("DEPRECATION")
    private val behaviors = EnumTable(
        "showBarsByTouch" to WindowInsetsController.BEHAVIOR_SHOW_BARS_BY_TOUCH,
        "default" to WindowInsetsController.BEHAVIOR_DEFAULT,
        "showTransientBarsBySwipe" to WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE,
    )

    // WindowInsetsController.APPEARANCE_* (a bitmask; in JS an array of names). The two for caption
    // bars only exist from Android 15
    private val appearances = EnumTable(
        *buildList<Pair<String, Int>> {
            add("lightStatusBars" to WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS)
            add("lightNavigationBars" to WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS)
            if (Build.VERSION.SDK_INT >= 35) {
                add("transparentCaptionBarBackground" to WindowInsetsController.APPEARANCE_TRANSPARENT_CAPTION_BAR_BACKGROUND)
                add("lightCaptionBars" to WindowInsetsController.APPEARANCE_LIGHT_CAPTION_BARS)
            }
        }.toTypedArray(),
    )
    private val appearanceMask: Int = appearances.names.fold(0) { m, n -> m or appearances.forArgument("", n) }

    // The inset types hide() and show() can control; the others (gestures, cutout) cannot be hidden
    private val controllable = EnumTable(
        "statusBars" to WindowInsets.Type.statusBars(),
        "navigationBars" to WindowInsets.Type.navigationBars(),
        "captionBar" to WindowInsets.Type.captionBar(),
        "systemBars" to WindowInsets.Type.systemBars(),
        "ime" to WindowInsets.Type.ime(),
    )

    // AudioManager.STREAM_*. USE_DEFAULT_STREAM_TYPE (the system decides) is null in JS, not a name;
    // assistant only exists from Android 17
    private val streams = EnumTable(
        *buildList<Pair<String, Int>> {
            add("voiceCall" to AudioManager.STREAM_VOICE_CALL)
            add("system" to AudioManager.STREAM_SYSTEM)
            add("ring" to AudioManager.STREAM_RING)
            add("music" to AudioManager.STREAM_MUSIC)
            add("alarm" to AudioManager.STREAM_ALARM)
            add("notification" to AudioManager.STREAM_NOTIFICATION)
            add("dtmf" to AudioManager.STREAM_DTMF)
            add("accessibility" to AudioManager.STREAM_ACCESSIBILITY)
            if (Build.VERSION.SDK_INT >= 37) add("assistant" to AudioManager.STREAM_ASSISTANT)
        }.toTypedArray(),
    )

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "volumeControlStream" to streams,
        "screenOrientation" to orientations,
        "systemBarsBehavior" to behaviors,
        "systemBarsAppearance" to appearances,
        "controllableInsetsType" to controllable,
    )

    // ---- Reading arguments ----

    private fun bool(value: Any?, where: String): Boolean =
        value as? Boolean ?: throw NacreTypeError("$where: expected a boolean")

    private fun typesMask(value: Any?, where: String): Int {
        val names = value as? List<*> ?: throw NacreTypeError("$where: expected an array of inset types")
        return names.fold(0) { m, n -> m or controllable.forArgument(where, n) }
    }

    // ---- Activity ----

    private val controllers = WeakHashMap<Activity, NacreWindowInsetsController>()

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Activity && name == "windowInsetsController") {
            return controllers.getOrPut(target) { NacreWindowInsetsController(target) }
        }
        return NOT_MINE
    }

    // A Float as it is written (0.3f gives 0.3, not 0.30000001192092896)
    private fun num(f: Float): Double = f.toString().toDouble()

    override fun read(target: Any, name: String): String? {
        if (target is NacreWindowInsetsController) {
            val c = target.controller
            return when (name) {
                "systemBarsBehavior" -> behaviors.name(c.systemBarsBehavior)?.let(JSONObject::quote) ?: "null"
                "systemBarsAppearance" -> {
                    val bits = c.systemBarsAppearance
                    appearances.names.filter { bits and appearances.forArgument(name, it) != 0 }
                        .joinToString(",", "[", "]") { JSONObject.quote(it) }
                }
                else -> null
            }
        }
        val activity = target as? Activity ?: return null
        return when (name) {
            "requestedOrientation" -> orientations.name(activity.requestedOrientation)?.let(JSONObject::quote) ?: "null"
            "isSecure" -> (activity.window.attributes.flags and WindowManager.LayoutParams.FLAG_SECURE != 0).toString()
            "screenBrightness" -> {
                val b = activity.window.attributes.screenBrightness
                if (b < 0) "null" else num(b).toString()
            }
            "isInMultiWindowMode" -> activity.isInMultiWindowMode.toString()
            "hasWindowFocus" -> activity.hasWindowFocus().toString()
            "volumeControlStream" -> streams.name(activity.volumeControlStream)?.let(JSONObject::quote) ?: "null"
            else -> null
        }
    }

    override fun write(target: Any, name: String, value: Any?): Boolean {
        if (target is View) {
            if (name != "keepScreenOn") return false
            target.keepScreenOn = bool(value, name)
            return true
        }
        if (target is NacreWindowInsetsController) {
            val c = target.controller
            when (name) {
                "systemBarsBehavior" -> c.systemBarsBehavior = behaviors.forProperty(name, value)
                "systemBarsAppearance" -> {
                    val names = value as? List<*> ?: throw NacreTypeError("$name: expected an array of names")
                    val bits = names.fold(0) { m, n -> m or appearances.forProperty(name, n) }
                    c.setSystemBarsAppearance(bits, appearanceMask)
                }
                else -> return false
            }
            return true
        }
        val activity = target as? Activity ?: return false
        when (name) {
            "requestedOrientation" -> activity.requestedOrientation = orientations.forProperty(name, value)
            "isSecure" -> {
                val flag = WindowManager.LayoutParams.FLAG_SECURE
                if (bool(value, name)) activity.window.addFlags(flag) else activity.window.clearFlags(flag)
            }
            "screenBrightness" -> {
                val n = if (value == null) -1.0 else value as? Double ?: throw NacreTypeError("$name: expected a number or null")
                if (value != null && !(n >= 0.0 && n <= 1.0)) throw NacreTypeError("$name: expected a number between 0 and 1")
                val attrs = activity.window.attributes
                attrs.screenBrightness = if (value == null) WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE else n.toFloat()
                activity.window.attributes = attrs
            }
            "volumeControlStream" -> activity.volumeControlStream =
                if (value == null) AudioManager.USE_DEFAULT_STREAM_TYPE else streams.forProperty(name, value)
            "recentsScreenshotEnabled" -> {
                if (Build.VERSION.SDK_INT < 33) throw NacreTypeError("$name requires Android 13 (API 33)")
                activity.setRecentsScreenshotEnabled(bool(value, name))
            }
            else -> return false
        }
        return true
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target is NacreWindowInsetsController) {
            when (name) {
                "hide" -> target.controller.hide(typesMask(args.getOrNull(0), name))
                "show" -> target.controller.show(typesMask(args.getOrNull(0), name))
                else -> return null
            }
            return "null"
        }
        val activity = target as? Activity ?: return null
        return when (name) {
            "finish" -> { activity.finish(); "null" }
            "finishAndRemoveTask" -> { activity.finishAndRemoveTask(); "null" }
            "moveTaskToBack" -> activity.moveTaskToBack(bool(args.getOrNull(0), "$name: nonRoot")).toString()
            "reportFullyDrawn" -> { activity.reportFullyDrawn(); "null" }
            else -> null
        }
    }

    // ---- Window focus ----

    // One listener per activity on its window's view tree, installed while focus or blur has
    // listeners; it sends only the types that are subscribed
    private class FocusWatch(val listener: ViewTreeObserver.OnWindowFocusChangeListener) {
        val types = HashSet<String>()
    }
    private val focusWatches = WeakHashMap<Activity, FocusWatch>()

    private fun subscribeFocus(activity: Activity, type: String, on: Boolean) {
        val observer = activity.window.decorView.viewTreeObserver
        if (on) {
            val watch = focusWatches.getOrPut(activity) {
                val ref = WeakReference(activity)
                lateinit var w: FocusWatch
                w = FocusWatch { hasFocus ->
                    val a = ref.get() ?: return@FocusWatch
                    val t = if (hasFocus) "focus" else "blur"
                    if (t in w.types) host.emitter.plain(a, t)
                }
                observer.addOnWindowFocusChangeListener(w.listener)
                w
            }
            watch.types.add(type)
        } else {
            val watch = focusWatches[activity] ?: return
            watch.types.remove(type)
            if (watch.types.isEmpty()) {
                focusWatches.remove(activity)
                // The decor view's observer is the window's once attached; one that was replaced in
                // the meantime has already dropped its listeners
                if (observer.isAlive) observer.removeOnWindowFocusChangeListener(watch.listener)
            }
        }
    }

    // ---- Split screen ----

    private val modeListeners = WeakHashMap<Activity, Consumer<MultiWindowModeChangedInfo>>()

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val activity = target as? Activity ?: return false
        if (type == "focus" || type == "blur") {
            subscribeFocus(activity, type, on)
            return true
        }
        if (type != "multiwindowmodechange") return false
        val component = activity as? ComponentActivity
            ?: throw NacreTypeError("the activity must extend androidx.activity.ComponentActivity")
        if (on) {
            if (modeListeners.containsKey(activity)) return true
            val ref = WeakReference(activity)
            val listener = Consumer<MultiWindowModeChangedInfo> {
                ref.get()?.let { host.emitter.plain(it, "multiwindowmodechange") }
            }
            modeListeners[activity] = listener
            component.addOnMultiWindowModeChangedListener(listener)
        } else {
            modeListeners.remove(activity)?.let(component::removeOnMultiWindowModeChangedListener)
        }
        return true
    }
}
