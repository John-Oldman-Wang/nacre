// Safe area: activity.windowInsets, windowinsetschange, insets that follow animations frame by
// frame (the internal event
// @windowinsetsanimation, which JS turns into windowinsetsanimationstart / progress / end), and
//   whether the system pushes the window up when the keyboard appears
// (activity.softInputAdjust). The JS side is in
// builtin/parts/09-insets.js, Activity in 10-view.js, and 39-insets-animation.js. Units are dp
// (converted from pixels by the activity's density, may be fractional).
package nacre.runtime

import android.app.Activity
import android.os.Build
import android.view.WindowInsets
import android.view.WindowInsetsAnimation
import android.view.WindowManager
import java.lang.ref.WeakReference
import java.util.IdentityHashMap
import java.util.WeakHashMap

internal class WindowInsetsDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(Activity::class.java to "Activity")

    override val enums: Map<String, EnumTable<*>> = mapOf("softInputAdjust" to softInputAdjust)

    override fun read(target: Any, name: String): String? {
        if (target !is Activity) return null
        return when (name) {
            "windowInsets" ->
                target.window.decorView.rootWindowInsets?.let { insetsJson(it, densityOf(target)) } ?: "null"
            // The window's own parameters; reads back what was written (what the system chose for
            // unspecified is not written back here)
            "softInputAdjust" ->
                "\"${softInputAdjust.name(target.window.attributes.softInputMode and ADJUST_MASK)}\""
            else -> null
        }
    }

    override fun write(target: Any, name: String, value: Any?): Boolean {
        if (target !is Activity || name != "softInputAdjust") return false
        // Only the adjust bits are changed; the other bits of softInputMode (the keyboard's initial
        // state) are kept as they are. Window.setSoftInputMode is not used: when the whole value is
        // 0 (all unspecified) it only marks the window as "use the theme default" without changing
        // the window's parameters, so after writing 'unspecified' the old value would still be read
        // back (measured). The window's parameters are changed and handed back, and the system lays
        // out with the new parameters
        val adjust = softInputAdjust.forProperty("softInputAdjust", value)
        val attrs = target.window.attributes
        attrs.softInputMode = (attrs.softInputMode and ADJUST_MASK.inv()) or adjust
        target.window.attributes = attrs
        return true
    }

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (target !is Activity) return false
        val decor = target.window.decorView
        when (type) {
            "windowinsetschange" -> {
                // Every time the system dispatches window insets it goes through the activity's
                // outermost view first. The event is only sent when the value changed (the system
                // dispatches the same value several times); the dispatch itself is handed to its
                // default handling unchanged, with no layout decisions made for JS. Dispatched
                // synchronously: the system dispatches while laying out this frame, so padding and
                // positions changed in a listener take effect in this frame. Deferring it a turn
                // would make JS lag 1-2 frames behind changes without animation (switching to the
                // emoji panel, changing input method), which shows as flicker in screen recordings
                lastInsets.remove(target)
                if (on) {
                    decor.setOnApplyWindowInsetsListener { v, insets ->
                        if (insets != lastInsets[target]) {
                            lastInsets[target] = insets
                            host.emitter.plainNow(target, "windowinsetschange")
                        }
                        v.onApplyWindowInsets(insets)
                    }
                } else {
                    decor.setOnApplyWindowInsetsListener(null)
                }
            }
            ANIMATION_EVENT -> decor.setWindowInsetsAnimationCallback(if (on) AnimationRelay(target) else null)
            else -> return false
        }
        return true
    }

    // The insets last sent for each activity (there may be several activities at once). Keys are
    // weak references; the entry goes away with the activity
    private val lastInsets = WeakHashMap<Activity, WindowInsets>()

    // Animation ids: the same animation has the same id in start, progress and end, and JS uses it
    // to match the same object
    private var nextAnimationId = 1

    // Installed on the activity's outermost view. The system calls onPrepare first, then dispatches
    // the end insets (windowinsetschange arrives with the final values) and lays out, then onStart
    // (only now are there bounds), onProgress every frame, and finally onEnd. All four are
    // dispatched synchronously: view properties changed in a listener are drawn with this frame.
    // The dispatch mode continues down the subtree and the return value is passed through
    // unchanged: how insets are distributed to subviews is up to JS, native does not change them
    private inner class AnimationRelay(activity: Activity) :
        WindowInsetsAnimation.Callback(WindowInsetsAnimation.Callback.DISPATCH_MODE_CONTINUE_ON_SUBTREE) {

        private val ref = WeakReference(activity)

        // The animations handed to JS (those seen in onPrepare or onStart) -> id. Removed on onEnd
        private val ids = IdentityHashMap<WindowInsetsAnimation, Int>()

        override fun onPrepare(animation: WindowInsetsAnimation) {
            val activity = ref.get() ?: return
            val id = nextAnimationId++
            ids[animation] = id
            emit(activity, "{\"phase\":\"prepare\",\"animation\":{${identityFields(id, animation)}," +
                "${progressFields(animation)}}}")
        }

        override fun onStart(animation: WindowInsetsAnimation, bounds: WindowInsetsAnimation.Bounds):
            WindowInsetsAnimation.Bounds {
            val activity = ref.get() ?: return bounds
            // Usually the id was assigned in onPrepare; if the callback was installed after
            // onPrepare, it is assigned here
            val id = ids.getOrPut(animation) { nextAnimationId++ }
            val density = densityOf(activity)
            val lower = bounds.lowerBound
            val upper = bounds.upperBound
            val json = "{${identityFields(id, animation)}," +
                "\"lowerBound\":[${lower.left / density},${lower.top / density},${lower.right / density},${lower.bottom / density}]," +
                "\"upperBound\":[${upper.left / density},${upper.top / density},${upper.right / density},${upper.bottom / density}]," +
                progressFields(animation) + "}"
            emit(activity, "{\"phase\":\"start\",\"animation\":$json}")
            return bounds
        }

        override fun onProgress(insets: WindowInsets, running: MutableList<WindowInsetsAnimation>): WindowInsets {
            val activity = ref.get() ?: return insets
            val animations = running.mapNotNull { a -> ids[a]?.let { "{\"id\":$it,${progressFields(a)}}" } }
            emit(activity, "{\"phase\":\"progress\",\"windowInsets\":${insetsJson(insets, densityOf(activity))}," +
                "\"animations\":${animations.joinToString(",", "[", "]")}}")
            return insets
        }

        override fun onEnd(animation: WindowInsetsAnimation) {
            val id = ids.remove(animation) ?: return
            val activity = ref.get() ?: return
            emit(activity, "{\"phase\":\"end\",\"animation\":{\"id\":$id,${progressFields(animation)}}}")
        }

        private fun emit(activity: Activity, detail: String) {
            host.emitter.jsonNow(activity, ANIMATION_EVENT, "{\"detail\":$detail}", "CustomEvent", false)
        }
    }

    // The fixed fields of one animation: id, which inset types, duration (-1 for finger-driven ones
    // without a fixed length, passed as null)
    private fun identityFields(id: Int, a: WindowInsetsAnimation): String {
        val duration = a.durationMillis
        return "\"id\":$id,\"types\":${typesJson(a.typeMask)}," +
            "\"duration\":${if (duration < 0) "null" else duration.toString()}"
    }

    // Progress at this moment: Floats are converted the way they are written, without a tail
    private fun progressFields(a: WindowInsetsAnimation): String =
        "\"fraction\":${num(a.fraction)},\"interpolatedFraction\":${num(a.interpolatedFraction)},\"alpha\":${num(a.alpha)}"

    private fun num(f: Float): Double = f.toString().toDouble()

    // Bitmask -> array of names, following the method names of WindowInsets.Type, from low bit to
    // high
    private fun typesJson(mask: Int): String = animationTypes
        .filter { (_, bit) -> mask and bit != 0 }
        .joinToString(",", "[", "]") { (name, _) -> "\"$name\"" }

    private val animationTypes: List<Pair<String, Int>> = buildList {
        add("statusBars" to WindowInsets.Type.statusBars())
        add("navigationBars" to WindowInsets.Type.navigationBars())
        add("captionBar" to WindowInsets.Type.captionBar())
        add("ime" to WindowInsets.Type.ime())
        add("systemGestures" to WindowInsets.Type.systemGestures())
        add("mandatorySystemGestures" to WindowInsets.Type.mandatorySystemGestures())
        add("tappableElement" to WindowInsets.Type.tappableElement())
        add("displayCutout" to WindowInsets.Type.displayCutout())
        if (Build.VERSION.SDK_INT >= 34) add("systemOverlays" to WindowInsets.Type.systemOverlays())
    }

    // The activity's density (how many pixels 1 dp is). Converting a Float straight to Double
    // brings a tail, so it is converted the way it is written; it is the same number as the
    // @metrics ViewDomain hands to JS, so it matches when JS converts dp back to pixels
    private fun densityOf(activity: Activity): Double =
        activity.resources.displayMetrics.density.toString().toDouble()

    // Each inset type uses the WindowInsets.Type name, and each is [left, top, right, bottom], in
    // dp; visible has the same names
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
        val values = types.entries.joinToString(",") { (name, type) ->
            val i = insets.getInsets(type)
            "\"$name\":[${i.left / density},${i.top / density},${i.right / density},${i.bottom / density}]"
        }
        // Whether each kind of window is showing (for a composite type such as systemBars: all of
        // them)
        val visible = types.entries.joinToString(",") { (name, type) -> "\"$name\":${insets.isVisible(type)}" }
        return "{$values,\"visible\":{$visible}}"
    }

    private companion object {
        const val ANIMATION_EVENT = "@windowinsetsanimation"
        const val ADJUST_MASK = WindowManager.LayoutParams.SOFT_INPUT_MASK_ADJUST

        // Whether the system pushes the window up when the keyboard appears: SOFT_INPUT_ADJUST_*
        // without the prefix. resize was marked deprecated in Android 11 (when drawing edge to edge
        // the window no longer shrinks, only insets are dispatched), but it is still the "do not
        // push" value
        @Suppress("DEPRECATION")
        val softInputAdjust = EnumTable(
            "unspecified" to WindowManager.LayoutParams.SOFT_INPUT_ADJUST_UNSPECIFIED,
            "resize" to WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE,
            "pan" to WindowManager.LayoutParams.SOFT_INPUT_ADJUST_PAN,
            "nothing" to WindowManager.LayoutParams.SOFT_INPUT_ADJUST_NOTHING,
        )
    }
}
