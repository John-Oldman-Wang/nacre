// Runtime permissions: whether the App has one (application.checkSelfPermission), asking the user
// (activity.requestPermissions) and whether to explain first
// (activity.shouldShowRequestPermissionRationale). The JS side is in builtin/parts/53-permissions.js.
//
// Permissions are declared in the App's manifest: nacre.config.json's permissions, plus whatever
// libraries' manifests add. JS refuses a name that is not declared before calling here, using the
// list it reads once from @requestedPermissions, and refuses a second request on an activity while
// one is waiting (Android runs one at a time). JS has already converted and checked the arguments;
// this side only validates.
//
// A request goes through the activity's own ActivityResultRegistry, registered for that one request
// and unregistered once it settles, so nothing has to be registered before the activity starts. An
// empty answer means Android cancelled the request (something else on the activity asked at the
// same moment): AbortError. The activity destroyed before the answer also gives AbortError; an
// answer the system still delivers afterwards goes nowhere.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.content.pm.PackageManager
import android.os.Handler
import android.os.Looper
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import org.json.JSONArray
import org.json.JSONObject

internal class PermissionsDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Application::class.java to "Application",
        Activity::class.java to "Activity",
    )

    private val main = Handler(Looper.getMainLooper())

    private fun permissionName(value: Any?, where: String): String {
        val name = value as? String ?: throw NacreTypeError("$where: expected a permission name")
        if (name.isEmpty()) throw NacreTypeError("$where: the permission name is empty")
        return name
    }

    override fun read(target: Any, name: String): String? {
        if (target !is Application || name != "@requestedPermissions") return null
        // The merged manifest: the App's own permissions and those its libraries add
        @Suppress("DEPRECATION")
        val info = target.packageManager.getPackageInfo(target.packageName, PackageManager.GET_PERMISSIONS)
        return JSONArray((info.requestedPermissions ?: emptyArray()).toList()).toString()
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target is Application && name == "checkSelfPermission") {
            val granted = target.checkSelfPermission(permissionName(args.getOrNull(0), name)) ==
                PackageManager.PERMISSION_GRANTED
            return JSONObject.quote(if (granted) "granted" else "denied")
        }
        if (target is Activity && name == "shouldShowRequestPermissionRationale") {
            return target.shouldShowRequestPermissionRationale(permissionName(args.getOrNull(0), name)).toString()
        }
        return null
    }

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is Activity || name != "requestPermissions") return false
        val activity = target as? ComponentActivity
            ?: throw NacreTypeError("the activity must extend androidx.activity.ComponentActivity")
        val list = args.getOrNull(0) as? List<*> ?: throw NacreTypeError("$name: expected an array of permission names")
        val names = list.map { permissionName(it, name) }.distinct()
        if (names.isEmpty()) throw NacreTypeError("$name: expected at least one permission name")
        Request(activity, names.toTypedArray(), callId).start()
        return true
    }

    // One request: registered when it starts, unregistered when it settles (answered, cancelled, or
    // the activity destroyed), whichever comes first
    private inner class Request(
        private val activity: ComponentActivity,
        private val names: Array<String>,
        private val callId: Int,
    ) {
        private var settled = false
        private var launcher: ActivityResultLauncher<Array<String>>? = null
        private val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_DESTROY) {
                settle { host.settle.reject(callId, "AbortError", "The activity was destroyed before the user answered") }
            }
        }

        fun start() {
            // Destroyed but not yet released in JS (asked from an activitydestroy listener): the
            // lifecycle sends no more events, so settle now
            if (activity.isDestroyed || activity.lifecycle.currentState == Lifecycle.State.DESTROYED) {
                settle { host.settle.reject(callId, "AbortError", "The activity was destroyed before the user answered") }
                return
            }
            val l = activity.activityResultRegistry.register(
                "nacre.requestPermissions.$callId",
                ActivityResultContracts.RequestMultiplePermissions(),
            ) { result -> answered(result) }
            launcher = l
            activity.lifecycle.addObserver(observer)
            l.launch(names)
        }

        private fun answered(result: Map<String, Boolean>) {
            settle {
                if (result.isEmpty()) {
                    host.settle.reject(callId, "AbortError", "Android cancelled the permission request")
                } else {
                    // One key per name, in the order asked; a name missing from the answer was not
                    // granted
                    val json = JSONObject()
                    for (n in names) json.put(n, if (result[n] == true) "granted" else "denied")
                    host.settle.json(callId, json.toString())
                }
            }
        }

        private inline fun settle(body: () -> Unit) {
            if (settled) return
            settled = true
            activity.lifecycle.removeObserver(observer)
            // Unregistered after the registry has finished handing out this answer: unregistering
            // inside the callback would leave its request code behind
            launcher?.let { l -> main.post { l.unregister() } }
            body()
        }
    }
}
