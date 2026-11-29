// The animation group: interpolators (the BaseInterpolator family), Animator / ValueAnimator /
// ObjectAnimator, view.animate(); the frame clock behind requestAnimationFrame (Choreographer); the
// system's animation duration scale. The JS side is in builtin/parts/37-animation.js.
//
// Durations and times are in milliseconds. Lengths have already been converted to pixels by JS
// using the activity's density. Animator notifications are turned into events following
// AnimatorListener, dispatched on the next turn, not cancelable: start, end, cancel, repeat, pause
// and resume are always sent (they are rare, and JS relies on end to let go of the wrapper of a
// running animator); update comes once per frame and is only installed when someone subscribes.
//
// The view properties that animations change (alpha, translationX...) are read here: they are state
// the system also changes, so while attached JS reads native. The value read is the float as is
// (0.3f reads as 0.30000001192092896); JS compares it with its own stored value before deciding
// which to use.
package nacre.runtime

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.ArgbEvaluator
import android.animation.ObjectAnimator
import android.animation.PropertyValuesHolder
import android.animation.TimeInterpolator
import android.animation.ValueAnimator
import android.database.ContentObserver
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.Property
import android.view.Choreographer
import android.view.View
import android.view.animation.AccelerateDecelerateInterpolator
import android.view.animation.AccelerateInterpolator
import android.view.animation.AnticipateInterpolator
import android.view.animation.AnticipateOvershootInterpolator
import android.view.animation.BaseInterpolator
import android.view.animation.BounceInterpolator
import android.view.animation.CycleInterpolator
import android.view.animation.DecelerateInterpolator
import android.view.animation.LinearInterpolator
import android.view.animation.OvershootInterpolator
import android.view.animation.PathInterpolator
import java.util.Collections
import java.util.WeakHashMap

// The frame clock behind requestAnimationFrame. On the JS side it is an internal class not exposed
// globally (NacreFrameClock): while callbacks are waiting JS calls request, and when Choreographer
// calls on the next frame a frame event is sent with that frame's time (System.nanoTime in
// milliseconds; JS converts it to the performance.now() origin). Changes to the animation duration
// scale are also sent from it
internal class FrameClock

internal class AnimationDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        // View is created by ViewDomain; it is registered here so that view.animate() and reads of
        // animated properties ask this group
        View::class.java to "View",
        BaseInterpolator::class.java to "BaseInterpolator",
        LinearInterpolator::class.java to "LinearInterpolator",
        AccelerateInterpolator::class.java to "AccelerateInterpolator",
        DecelerateInterpolator::class.java to "DecelerateInterpolator",
        AccelerateDecelerateInterpolator::class.java to "AccelerateDecelerateInterpolator",
        AnticipateInterpolator::class.java to "AnticipateInterpolator",
        OvershootInterpolator::class.java to "OvershootInterpolator",
        AnticipateOvershootInterpolator::class.java to "AnticipateOvershootInterpolator",
        BounceInterpolator::class.java to "BounceInterpolator",
        CycleInterpolator::class.java to "CycleInterpolator",
        PathInterpolator::class.java to "PathInterpolator",
        Animator::class.java to "Animator",
        ValueAnimator::class.java to "ValueAnimator",
        ObjectAnimator::class.java to "ObjectAnimator",
        FrameClock::class.java to "NacreFrameClock",
    )

    // ---- Enums ----

    private val repeatModes = EnumTable("restart" to ValueAnimator.RESTART, "reverse" to ValueAnimator.REVERSE)

    override val enums: Map<String, EnumTable<*>> = mapOf("repeatMode" to repeatModes)

    // ---- Value conversion (JS has already converted per Web IDL and checked ranges; this side
    // only checks types) ----

    private fun float(v: Any?, what: String): Float =
        (v as? Double)?.toFloat() ?: throw NacreTypeError("$what must be a number")

    private fun long(v: Any?, what: String): Long =
        (v as? Double)?.toLong() ?: throw NacreTypeError("$what must be a number")

    private fun int(v: Any?, what: String): Int =
        (v as? Double)?.toInt() ?: throw NacreTypeError("$what must be a number")

    private fun bool(v: Any?, what: String): Boolean =
        v as? Boolean ?: throw NacreTypeError("$what must be a boolean")

    private fun list(v: Any?, what: String): List<*> {
        val l = v as? List<*> ?: throw NacreTypeError("$what must be an array")
        if (l.isEmpty()) throw NacreTypeError("$what needs at least one value")
        return l
    }

    private fun floats(v: Any?, what: String): FloatArray = list(v, what).let { l -> FloatArray(l.size) { float(l[it], what) } }
    private fun ints(v: Any?, what: String): IntArray = list(v, what).let { l -> IntArray(l.size) { int(l[it], what) } }

    // Colors: unsigned ARGB integers (parsed by JS)
    private fun colors(v: Any?, what: String): IntArray = list(v, what).let { l ->
        IntArray(l.size) {
            val d = l[it] as? Double ?: throw NacreTypeError("$what must be colors")
            if (d < 0 || d > 0xFFFFFFFFL.toDouble() || d != Math.floor(d)) throw NacreTypeError("$what must be colors")
            d.toLong().toInt()
        }
    }

    // null is Android's default curve (accelerate, then decelerate). Java's setInterpolator(null)
    // is linear; that is not copied here
    private fun interpolatorArg(objects: List<Any?>, i: Int, where: String): TimeInterpolator {
        val o = objects.getOrNull(i) ?: return AccelerateDecelerateInterpolator()
        return o as? TimeInterpolator ?: throw NacreTypeError("$where: argument ${i + 1} must be an interpolator")
    }

    // Writes the float as a double as is (0.3f is written as 0.30000001192092896); JS compares as
    // float
    private fun exact(f: Float): String = if (f.isFinite()) f.toDouble().toString() else "null"

    // ---- Color animations ----
    //
    // The values of a color animation are Integers and cannot be told apart from integer
    // animations, so we record which ones are color animations; animatedValue is handed to JS
    // wrapped as {"argb": n}, and JS writes it as a CSS color string
    private val argbAnimators: MutableSet<ValueAnimator> = Collections.newSetFromMap(WeakHashMap())

    // ---- Constructing objects ----

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? = when (className) {
        "LinearInterpolator" -> LinearInterpolator()
        "AccelerateInterpolator" -> AccelerateInterpolator(float(args.getOrNull(0), "factor"))
        "DecelerateInterpolator" -> DecelerateInterpolator(float(args.getOrNull(0), "factor"))
        "AccelerateDecelerateInterpolator" -> AccelerateDecelerateInterpolator()
        "AnticipateInterpolator" -> AnticipateInterpolator(float(args.getOrNull(0), "tension"))
        "OvershootInterpolator" -> OvershootInterpolator(float(args.getOrNull(0), "tension"))
        "AnticipateOvershootInterpolator" ->
            AnticipateOvershootInterpolator(float(args.getOrNull(0), "tension"), float(args.getOrNull(1), "extraTension"))
        "BounceInterpolator" -> BounceInterpolator()
        "CycleInterpolator" -> CycleInterpolator(float(args.getOrNull(0), "cycles"))
        "PathInterpolator" -> PathInterpolator(float(args.getOrNull(0), "x1"), float(args.getOrNull(1), "y1"),
                                               float(args.getOrNull(2), "x2"), float(args.getOrNull(3), "y2"))
        // Empty; JS then sets values and the rest (an ObjectAnimator's target and values are handed
        // over when playback starts)
        "ValueAnimator" -> watched(ValueAnimator())
        "ObjectAnimator" -> watched(ObjectAnimator())
        // Animator and BaseInterpolator are abstract classes; the frame clock is created by the
        // runtime
        else -> throw NacreTypeError("Illegal constructor: $className cannot be constructed")
    }

    // An animator created by JS gets its listener as soon as it is created: start, end and the
    // others are always sent
    private fun <T : ValueAnimator> watched(a: T): T {
        a.addListener(object : Animator.AnimatorListener {
            override fun onAnimationStart(animation: Animator) = host.emitter.plain(animation, "start")
            override fun onAnimationEnd(animation: Animator) {
                // One playback ended (both on completion and on cancel): the ObjectAnimator lets go
                // of its target. It holds the target strongly, the target view holds the activity,
                // and if JS kept holding the animator the activity could not be released after
                // being destroyed. JS sets it again before the next playback (@configure). It is
                // released here on the spot rather than waiting for JS's end (deferred to the next
                // turn, by which time the next playback may already have started)
                if (animation is ObjectAnimator) animation.target = null
                host.emitter.plain(animation, "end")
            }
            override fun onAnimationCancel(animation: Animator) = host.emitter.plain(animation, "cancel")
            override fun onAnimationRepeat(animation: Animator) = host.emitter.plain(animation, "repeat")
        })
        a.addPauseListener(object : Animator.AnimatorPauseListener {
            override fun onAnimationPause(animation: Animator) = host.emitter.plain(animation, "pause")
            override fun onAnimationResume(animation: Animator) = host.emitter.plain(animation, "resume")
        })
        return a
    }

    // ---- Reading properties ----

    override fun read(target: Any, name: String): String? = when (target) {
        is ValueAnimator -> readAnimator(target, name)
        is View -> readView(target, name)
        else -> null
    }

    private fun readAnimator(a: ValueAnimator, name: String): String? = when (name) {
        "animatedValue" -> when (val v = a.animatedValue) {
            is Float -> exact(v)
            is Int -> if (a in argbAnimators) "{\"argb\":${v.toLong() and 0xFFFFFFFFL}}" else v.toString()
            else -> "null"
        }
        "animatedFraction" -> exact(a.animatedFraction)
        "currentPlayTime" -> a.currentPlayTime.toString()
        "isRunning" -> a.isRunning.toString()
        "isStarted" -> a.isStarted.toString()
        "isPaused" -> a.isPaused.toString()
        else -> null
    }

    // Properties changed by animations (pixels, degrees, 0-1), float as is. The appearance group
    // (AppearanceDomain) only sets them, it does not read
    private fun readView(v: View, name: String): String? = viewProperties[name]?.let { exact(it.get(v)) }

    // ---- Writing properties ----

    override fun write(target: Any, name: String, value: Any?): Boolean {
        val a = target as? ValueAnimator ?: return false
        when (name) {
            "duration" -> a.duration = long(value, name)
            "startDelay" -> a.startDelay = long(value, name)
            // -1 is infinite (Infinity on the JS side)
            "repeatCount" -> a.repeatCount = int(value, name).let { if (it < 0) ValueAnimator.INFINITE else it }
            "repeatMode" -> a.repeatMode = repeatModes.forProperty(name, value)
            "currentPlayTime" -> a.currentPlayTime = long(value, name)
            "autoCancel" -> (a as? ObjectAnimator ?: return false).setAutoCancel(bool(value, name))
            else -> return false
        }
        return true
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        when (target) {
            is TimeInterpolator -> {
                if (name != "getInterpolation") return null
                return exact(target.getInterpolation(float(args.getOrNull(0), name)))
            }
            is ValueAnimator -> when (name) {
                "start" -> target.start()
                "cancel" -> target.cancel()
                "end" -> target.end()
                "pause" -> target.pause()
                "resume" -> target.resume()
                "reverse" -> target.reverse()
                "setInterpolator" -> target.interpolator = interpolatorArg(objects, 0, name)
                "@values" -> setValues(target, args)
                "@configure" -> configure(target as? ObjectAnimator ?: return null, args, objects)
                // The target left the activity: cancel this playback and let go of the target. One
                // that only had currentPlayTime moved and never played gets no end, so release it
                // too
                "@release" -> {
                    val a = target as? ObjectAnimator ?: return null
                    a.cancel()
                    a.target = null
                }
                else -> return null
            }
            is FrameClock -> when (name) {
                "request" -> requestFrame()
                else -> return null
            }
            else -> return null
        }
        return "null"
    }

    // values: a new PropertyValuesHolder each time (modifying the old one leaves old keyframes
    // behind when switching from integers to decimals)
    private fun setValues(a: ValueAnimator, args: List<*>) {
        when (args.getOrNull(0)) {
            "float" -> {
                a.setValues(PropertyValuesHolder.ofFloat("", *floats(args.getOrNull(1), "values")))
                argbAnimators.remove(a)
            }
            "argb" -> {
                a.setValues(PropertyValuesHolder.ofInt("", *colors(args.getOrNull(1), "values")))
                a.setEvaluator(ArgbEvaluator())
                argbAnimators.add(a)
            }
            else -> throw NacreTypeError("@values: unknown kind")
        }
    }

    // Before an ObjectAnimator starts playing: the target (a view), the property name (Java's
    // property name, setXxx found by reflection), integer or decimal, the values (pixels)
    private fun configure(a: ObjectAnimator, args: List<*>, objects: List<Any?>) {
        val view = objects.getOrNull(0) as? View ?: throw NacreTypeError("@configure: target must be a View")
        val property = args.getOrNull(1) as? String ?: throw NacreTypeError("@configure: propertyName must be a string")
        a.setValues(when (args.getOrNull(2)) {
            "int" -> PropertyValuesHolder.ofInt(property, *ints(args.getOrNull(3), "values"))
            else -> PropertyValuesHolder.ofFloat(property, *floats(args.getOrNull(3), "values"))
        })
        a.target = view
    }

    // ---- view.animate() ----
    //
    // Each animate call gets one ValueAnimator (0 -> 1) that interpolates the properties from start
    // to end on every frame by progress (the start values are read when it really starts, after the
    // delay). On the same view and property, the one that starts later takes over from the earlier
    // one: the earlier animation no longer drives that property; an animation whose properties have
    // all been taken over is canceled and resolves false. Same rule as ViewPropertyAnimator, except
    // that each call has its own result
    private val viewProperties: Map<String, Property<View, Float>> = mapOf(
        "alpha" to View.ALPHA,
        "translationX" to View.TRANSLATION_X,
        "translationY" to View.TRANSLATION_Y,
        "translationZ" to View.TRANSLATION_Z,
        "scaleX" to View.SCALE_X,
        "scaleY" to View.SCALE_Y,
        "rotation" to View.ROTATION,
        "rotationX" to View.ROTATION_X,
        "rotationY" to View.ROTATION_Y,
        "elevation" to object : Property<View, Float>(Float::class.java, "elevation") {
            override fun get(v: View) = v.elevation
            override fun set(v: View, value: Float) { v.elevation = value }
        },
    )

    private inner class ViewAnimation(val id: Int, val view: View, val ends: MutableMap<String, Float>, val callId: Int) {
        val animator: ValueAnimator = ValueAnimator.ofFloat(0f, 1f)
        val starts = HashMap<String, Float>()
        var cancelled = false

        fun start(duration: Long, delay: Long, interpolator: TimeInterpolator) {
            animator.duration = duration
            animator.startDelay = delay
            animator.interpolator = interpolator
            animator.addListener(object : AnimatorListenerAdapter() {
                override fun onAnimationStart(animation: Animator) {
                    for ((name, _) in ends) starts[name] = viewProperties.getValue(name).get(view)
                }
                override fun onAnimationCancel(animation: Animator) { cancelled = true }
                override fun onAnimationEnd(animation: Animator) = finish(this@ViewAnimation, !cancelled)
            })
            animator.addUpdateListener {
                val f = it.animatedValue as Float
                for ((name, end) in ends) {
                    val start = starts[name] ?: continue
                    viewProperties.getValue(name).set(view, start + (end - start) * f)
                }
            }
            animator.start()
        }
    }

    private val viewAnimations = HashMap<Int, ViewAnimation>()
    private val owners = WeakHashMap<View, HashMap<String, ViewAnimation>>()

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is View || name != "@animate") return false
        val id = int(args.getOrNull(0), "id")
        val names = list(args.getOrNull(1), "names").map { it as? String ?: throw NacreTypeError("names must be strings") }
        val values = floats(args.getOrNull(2), "values")
        val ends = LinkedHashMap<String, Float>()
        for ((i, n) in names.withIndex()) {
            if (n !in viewProperties) throw NacreTypeError("$n cannot be animated")
            ends[n] = values[i]
        }
        val a = ViewAnimation(id, target, ends, callId)
        // Take over the same properties from earlier animations
        val mine = owners.getOrPut(target) { HashMap() }
        for (n in ends.keys) {
            val old = mine.put(n, a) ?: continue
            old.ends.remove(n)
            if (old.ends.isEmpty()) old.animator.cancel()
        }
        viewAnimations[id] = a
        a.start(long(args.getOrNull(3), "duration"), long(args.getOrNull(4), "delay"), interpolatorArg(objects, 5, name))
        return true
    }

    private fun finish(a: ViewAnimation, completed: Boolean) {
        if (viewAnimations.remove(a.id) == null) return
        owners[a.view]?.let { mine -> mine.entries.removeAll { it.value === a } }
        host.settle.json(a.callId, completed.toString())
    }

    // ---- Events ----

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        when (target) {
            is ValueAnimator -> {
                // The others are always sent; no subscription needed
                if (type != "update") return type in ANIMATOR_EVENTS
                if (on) target.addUpdateListener(updateListener) else target.removeUpdateListener(updateListener)
                return true
            }
            is FrameClock -> when (type) {
                // frame is only sent after JS called request; no subscription needed
                "frame" -> return true
                "durationscalechange" -> {
                    watchDurationScale(on)
                    return true
                }
                else -> return false
            }
            else -> return false
        }
    }

    private val updateListener = ValueAnimator.AnimatorUpdateListener { host.emitter.plain(it, "update") }

    // ---- Frame clock ----

    private val clock = FrameClock()
    private var frameRequested = false
    private val frameCallback = Choreographer.FrameCallback { frameTimeNanos ->
        frameRequested = false
        host.emitter.json(clock, "frame", "{\"detail\":${frameTimeNanos / 1e6}}", "CustomEvent")
    }

    // Call once on the next frame. Only called when JS has callbacks waiting and this frame has not
    // been requested yet
    private fun requestFrame() {
        if (frameRequested) return
        frameRequested = true
        Choreographer.getInstance().postFrameCallback(frameCallback)
    }

    // ---- Animation duration scale ----
    //
    // From Android 13 the system has a ready-made getter and change notification; on 11 and 12 the
    // system setting is read and watched with a ContentObserver
    private val hasScaleApi = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
    private var lastScale = Float.NaN
    private var scaleListener: Any? = null

    private fun durationScale(): Float =
        if (hasScaleApi) ValueAnimator.getDurationScale()
        else Settings.Global.getFloat(host.app.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f)

    // Only sent when the value really changed (the system may notify the same value repeatedly)
    private fun scaleMaybeChanged(scale: Float) {
        if (scale == lastScale) return
        lastScale = scale
        host.emitter.plain(clock, "durationscalechange")
    }

    private fun watchDurationScale(on: Boolean) {
        if (on == (scaleListener != null)) return
        if (on) {
            lastScale = durationScale()
            if (hasScaleApi) {
                val l = ValueAnimator.DurationScaleChangeListener { scaleMaybeChanged(it) }
                ValueAnimator.registerDurationScaleChangeListener(l)
                scaleListener = l
            } else {
                val observer = object : ContentObserver(Handler(Looper.getMainLooper())) {
                    override fun onChange(selfChange: Boolean) = scaleMaybeChanged(durationScale())
                }
                host.app.contentResolver.registerContentObserver(
                    Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE), false, observer)
                scaleListener = observer
            }
        } else {
            val l = scaleListener
            if (hasScaleApi && l is ValueAnimator.DurationScaleChangeListener) {
                ValueAnimator.unregisterDurationScaleChangeListener(l)
            } else if (l is ContentObserver) {
                host.app.contentResolver.unregisterContentObserver(l)
            }
            scaleListener = null
        }
    }

    // ---- Class level ----

    // There is only one frame clock (the class name @animation is only an address on the bridge)
    override fun classObject(className: String, name: String): Any? =
        if (className == "@animation" && name == "frameClock") clock else NOT_MINE

    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? {
        if (className != "@animation") return null
        return when (name) {
            // The same clock as the frame times Choreographer gives; JS uses it to convert to the
            // performance.now() origin
            "now" -> (System.nanoTime() / 1e6).toString()
            // The way the float is written (0.5f is 0.5), without the tail from converting float to
            // double
            "durationScale" -> durationScale().toString().toDouble().toString().let { if (it.endsWith(".0")) it.dropLast(2) else it }
            // Canceled when view.animate() is aborted by its signal or the view leaves the
            // activity. Ones that already ended are left alone
            "cancelViewAnimation" -> {
                viewAnimations[int(args.getOrNull(0), "id")]?.animator?.cancel()
                "null"
            }
            else -> null
        }
    }

    override fun close() {
        Choreographer.getInstance().removeFrameCallback(frameCallback)
        watchDurationScale(false)
        for (a in viewAnimations.values.toList()) a.animator.cancel()
    }

    companion object {
        private val ANIMATOR_EVENTS = setOf("start", "end", "cancel", "repeat", "pause", "resume")
    }
}
