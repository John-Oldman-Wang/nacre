// The classes of the first vertical slice: Context, Activity, View, ViewGroup, LinearLayout,
// TextView. The JS side is in builtin/parts/10-view.js and 21-application.js.
package nacre.runtime

import android.app.Activity
import android.content.Context
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.TextView
import org.json.JSONObject
import java.util.IdentityHashMap

internal class ViewDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Context::class.java to "Context",
        Activity::class.java to "Activity",
        View::class.java to "View",
        ViewGroup::class.java to "ViewGroup",
        LinearLayout::class.java to "LinearLayout",
        TextView::class.java to "TextView",
    )

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? {
        val context = objects.getOrNull(0) as? Context
            ?: throw NacreTypeError("new $className: argument 1 must be a Context")
        return when (className) {
            "View" -> View(context)
            "LinearLayout" -> LinearLayout(context)
            "TextView" -> TextView(context)
            // Context and Activity are created by the system and ViewGroup is abstract; the JS side
            // already blocks these, this is a second guard
            else -> throw NacreTypeError("Illegal constructor: $className cannot be constructed")
        }
    }

    override fun read(target: Any, name: String): String? = when {
        target is TextView && name == "text" -> JSONObject.quote(target.text.toString())
        target is ViewGroup && name == "childCount" -> target.childCount.toString()
        target is View && name == "paddingLeft" -> target.paddingLeft.toString()
        target is View && name == "paddingTop" -> target.paddingTop.toString()
        target is View && name == "paddingRight" -> target.paddingRight.toString()
        target is View && name == "paddingBottom" -> target.paddingBottom.toString()
        else -> null
    }

    override fun write(target: Any, name: String, value: Any?): Boolean = when {
        target is TextView && name == "text" -> {
            // JS has already converted it to a string per Web IDL; this side only validates
            target.text = value as? String ?: throw NacreTypeError("text must be a string")
            true
        }
        else -> false
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        when {
            target is Activity && name == "setContentView" -> target.setContentView(viewArg(objects, name))
            target is ViewGroup && name == "addView" -> target.addView(viewArg(objects, name))
            target is View && name == "setPadding" -> {
                // JS has already converted them to four integers per Web IDL; this side only
                // validates
                val ints = args.map { (it as? Double)?.toInt() }
                if (ints.size != 4 || ints.any { it == null }) throw NacreTypeError("setPadding: expected 4 numbers")
                target.setPadding(ints[0]!!, ints[1]!!, ints[2]!!, ints[3]!!)
            }
            else -> return null
        }
        return "null"
    }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? = when {
        target is ViewGroup && name == "getChildAt" -> {
            // JS has already converted it to an integer per Web IDL; this side only validates
            val index = (args.getOrNull(0) as? Double)?.toInt()
                ?: throw NacreTypeError("getChildAt: index must be a number")
            target.getChildAt(index)
        }
        else -> NOT_MINE
    }

    private fun viewArg(objects: List<Any?>, where: String): View =
        objects.getOrNull(0) as? View ?: throw NacreTypeError("$where: argument 1 must be a View")

    // Class-level object property: application.activity (the class name @application is just an
    // address on the bridge)
    override fun classObject(className: String, name: String): Any? =
        if (className == "@application" && name == "activity") host.activity else NOT_MINE

    // click: the callback is installed only when someone subscribes, and removed when the last
    // listener is removed
    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val view = target as? View ?: return false
        if (type != "click") return false
        if (on) {
            clickableBefore[view] = view.isClickable
            // The callback receives the View itself, not an id: the JS wrapper may have been
            // collected long ago (when nothing references something on screen), so when a click
            // arrives the id is issued again and the wrapper rebuilt
            view.setOnClickListener { host.emitter.plain(it, "click") }
        } else {
            view.setOnClickListener(null)
            // setOnClickListener also makes the view clickable; restore it when removing
            clickableBefore.remove(view)?.let { view.isClickable = it }
        }
        return true
    }

    private val clickableBefore = IdentityHashMap<View, Boolean>()
}
