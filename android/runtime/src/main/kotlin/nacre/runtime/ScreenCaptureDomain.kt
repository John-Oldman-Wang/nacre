// Screenshot detection (Android 14 and later): the activity's screenshot event. The JS side is in
// builtin/parts/55-screenshot.js.
//
// The system's callback is registered on the activity when the first listener is added and
// unregistered when the last one is removed (JS only asks while the activity lives). It needs the
// normal permission DETECT_SCREEN_CAPTURE in the manifest: without it registering throws
// SecurityException, so JS asks whether the App has it first and only logs a warning. The Activity
// class is registered by other domains too; it is registered again here (same JS class name) so
// that NativeBridge also asks this domain about its events.
package nacre.runtime

import android.Manifest
import android.app.Activity
import android.content.pm.PackageManager
import android.os.Build
import java.lang.ref.WeakReference
import java.util.WeakHashMap

internal class ScreenCaptureDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(Activity::class.java to "Activity")

    private val callbacks = WeakHashMap<Activity, Any>()

    // Whether the event can be sent at all: Android 14 and later, with the permission declared (a
    // normal permission is granted at install, so declared means granted)
    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? {
        if (className != "@screenCapture" || name != "permitted") return null
        val permitted = Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE &&
            host.app.checkSelfPermission(Manifest.permission.DETECT_SCREEN_CAPTURE) == PackageManager.PERMISSION_GRANTED
        return permitted.toString()
    }

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val activity = target as? Activity ?: return false
        if (type != "screenshot") return false
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) return true
        if (on) {
            if (callbacks.containsKey(activity)) return true
            // The callback holds the activity weakly: the system keeps it until it is unregistered
            val ref = WeakReference(activity)
            val callback = Activity.ScreenCaptureCallback { ref.get()?.let { host.emitter.plain(it, "screenshot") } }
            activity.registerScreenCaptureCallback(activity.mainExecutor, callback)
            callbacks[activity] = callback
        } else {
            val callback = callbacks.remove(activity) as? Activity.ScreenCaptureCallback ?: return true
            activity.unregisterScreenCaptureCallback(callback)
        }
        return true
    }
}
