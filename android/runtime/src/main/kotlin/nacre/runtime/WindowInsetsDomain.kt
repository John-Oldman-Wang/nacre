// Safe area: activity.windowInsets and windowinsetschange. The JS side is in
// builtin/parts/09-insets.js and Activity in 10-view.js. Units are dp (converted from pixels by
// the activity's density, may be fractional).
package nacre.runtime

import android.app.Activity
import android.view.WindowInsets
import java.util.WeakHashMap

internal class WindowInsetsDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(Activity::class.java to "Activity")

    override fun read(target: Any, name: String): String? =
        if (target is Activity && name == "windowInsets") {
            target.window.decorView.rootWindowInsets?.let { insetsJson(it, densityOf(target)) } ?: "null"
        } else null

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (target !is Activity || type != "windowinsetschange") return false
        // Every time the system dispatches window insets it goes through the activity's outermost
        // view first. The event is only sent when the value changed (the system dispatches the same
        // value several times); the dispatch itself is handed to its default handling unchanged,
        // with no layout decisions made for JS
        val decor = target.window.decorView
        lastInsets.remove(target)
        if (on) {
            decor.setOnApplyWindowInsetsListener { v, insets ->
                if (insets != lastInsets[target]) {
                    lastInsets[target] = insets
                    host.emitter.plain(target, "windowinsetschange")
                }
                v.onApplyWindowInsets(insets)
            }
        } else {
            decor.setOnApplyWindowInsetsListener(null)
        }
        return true
    }

    // The insets last sent for each activity (there may be several activities at once). Keys are
    // weak references; the entry goes away with the activity
    private val lastInsets = WeakHashMap<Activity, WindowInsets>()

    // The activity's density (how many pixels 1 dp is). Converting a Float straight to Double
    // brings a tail, so it is converted the way it is written; it is the same number as the
    // @metrics ViewDomain hands to JS, so it matches when JS converts dp back to pixels
    private fun densityOf(activity: Activity): Double =
        activity.resources.displayMetrics.density.toString().toDouble()

    // Each inset type uses the WindowInsets.Type name, and each is [left, top, right, bottom], in
    // dp
    private fun insetsJson(insets: WindowInsets, density: Double): String {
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
            "\"$name\":[${i.left / density},${i.top / density},${i.right / density},${i.bottom / density}]"
        }
    }
}
