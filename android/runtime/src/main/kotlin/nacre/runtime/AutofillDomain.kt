// Autofill: View's autofillHints and importantForAutofill, and activity.autofillManager. The JS
// side is in builtin/parts/54-autofill.js.
//
// JS is the source of truth for the two view states; this side only sets them. The manager is one
// object per activity; it reaches the system's AutofillManager through the activity each time and
// holds the activity weakly, so it does not keep a destroyed activity alive. Once the activity is
// destroyed JS keeps the readings itself and calls nothing here. The Activity and View classes are
// registered by other domains too; they are registered again here (same JS class names) so that
// NativeBridge also asks this domain about their members.
package nacre.runtime

import android.app.Activity
import android.view.View
import android.view.autofill.AutofillManager
import java.lang.ref.WeakReference
import java.util.WeakHashMap

// What JS sees as activity.autofillManager. The system's manager can be missing (a device without
// autofill): then the three readings are false and the actions do nothing
internal class NacreAutofillManager(activity: Activity) {
    private val ref = WeakReference(activity)

    val manager: AutofillManager?
        get() = ref.get()?.getSystemService(AutofillManager::class.java)
}

internal class AutofillDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Activity::class.java to "Activity",
        View::class.java to "View",
        NacreAutofillManager::class.java to "AutofillManager",
    )

    // View.IMPORTANT_FOR_AUTOFILL_*
    private val importance = EnumTable(
        "auto" to View.IMPORTANT_FOR_AUTOFILL_AUTO,
        "yes" to View.IMPORTANT_FOR_AUTOFILL_YES,
        "no" to View.IMPORTANT_FOR_AUTOFILL_NO,
        "yesExcludeDescendants" to View.IMPORTANT_FOR_AUTOFILL_YES_EXCLUDE_DESCENDANTS,
        "noExcludeDescendants" to View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS)

    override val enums: Map<String, EnumTable<*>> = mapOf("importantForAutofill" to importance)

    private val managers = WeakHashMap<Activity, NacreAutofillManager>()

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Activity && name == "autofillManager") {
            return managers.getOrPut(target) { NacreAutofillManager(target) }
        }
        return NOT_MINE
    }

    override fun read(target: Any, name: String): String? {
        val m = (target as? NacreAutofillManager ?: return null).manager
        return when (name) {
            "isEnabled" -> (m?.isEnabled ?: false).toString()
            "hasEnabledAutofillServices" -> (m?.hasEnabledAutofillServices() ?: false).toString()
            "isAutofillSupported" -> (m?.isAutofillSupported ?: false).toString()
            else -> null
        }
    }

    override fun write(target: Any, name: String, value: Any?): Boolean {
        val view = target as? View ?: return false
        when (name) {
            // Non-empty strings; an empty list removes the hints
            "autofillHints" -> {
                val list = value as? List<*> ?: throw NacreTypeError("$name: expected an array of strings")
                val hints = list.map { it as? String ?: throw NacreTypeError("$name: expected an array of strings") }
                view.setAutofillHints(*hints.toTypedArray())
            }
            "importantForAutofill" -> view.importantForAutofill = importance.forProperty(name, value)
            else -> return false
        }
        return true
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        val m = (target as? NacreAutofillManager ?: return null).manager
        when (name) {
            "commit" -> m?.commit()
            "cancel" -> m?.cancel()
            // The view's native object in this activity (JS has checked it is attached here)
            "requestAutofill" -> {
                val view = objects.getOrNull(0) as? View
                    ?: throw NacreTypeError("requestAutofill: argument 1 must be a View")
                m?.requestAutofill(view)
            }
            else -> return null
        }
        return "null"
    }
}
