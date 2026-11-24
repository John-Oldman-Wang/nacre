// The animation group: interpolators (the BaseInterpolator family), Animator / ValueAnimator /
// ObjectAnimator, the ViewPropertyAnimator of view.animate(); the frame clock behind
// requestAnimationFrame (Choreographer); the system's animation duration scale. The JS side is in
// builtin/parts/37-animation.js.
//
// Durations and times are in milliseconds. Animation notifications are turned into events
// following AnimatorListener, dispatched on the next turn, not cancelable: start, end, cancel,
// repeat, pause and resume are always sent (they are rare, and JS relies on end to let go of the
// wrapper of a running animator); update comes once per frame and is only installed when someone
// subscribes.
package nacre.runtime

import android.animation.Animator
import android.animation.ObjectAnimator
import android.animation.TimeInterpolator
import android.animation.ValueAnimator
import android.database.ContentObserver
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.Choreographer
import android.view.View
import android.view.ViewPropertyAnimator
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
import java.util.IdentityHashMap
import java.util.WeakHashMap

// The frame clock behind requestAnimationFrame. On the JS side it is an internal class not exposed
// globally (NacreFrameClock): while callbacks are waiting JS calls request, and when Choreographer
// calls on the next frame a frame event is sent with that frame's time (System.nanoTime in
// milliseconds; JS converts it to the performance.now() origin). Changes to the animation duration
// scale are also sent from it
internal class FrameClock

internal class AnimationDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        // View is created by ViewDomain; it is registered here so that view.animate() asks this group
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
        ViewPropertyAnimator::class.java to "ViewPropertyAnimator",
        FrameClock::class.java to "NacreFrameClock",
    )

    // ---- Enums ----

    private val repeatModes = EnumTable("restart" to ValueAnimator.RESTART, "reverse" to ValueAnimator.REVERSE)
    // repeatCount is a count or this sentinel
    private val repeatCounts = EnumTable("infinite" to ValueAnimator.INFINITE)

    // ---- Value conversion (JS has already converted types per Web IDL; this side only validates)
    // ----

    private fun float(v: Any?, what: String): Float =
        (v as? Double)?.toFloat() ?: throw NacreTypeError("$what must be a number")

    private fun long(v: Any?, what: String): Long =
        (v as? Double)?.toLong() ?: throw NacreTypeError("$what must be a number")

    private fun int(v: Any?, what: String): Int =
        (v as? Double)?.toInt() ?: throw NacreTypeError("$what must be a number")

    private fun bool(v: Any?, what: String): Boolean =
        v as? Boolean ?: throw NacreTypeError("$what must be a boolean")

    private fun color(v: Any?, what: String): Int {
        val d = v as? Double ?: throw NacreTypeError("$what must be a color")
        if (d < 0 || d > 0xFFFFFFFFL.toDouble() || d != Math.floor(d)) throw NacreTypeError("$what must be a color")
        return d.toLong().toInt()
    }

    private fun list(v: Any?, what: String): List<*> {
        val l = v as? List<*> ?: throw NacreTypeError("$what must be an array")
        if (l.isEmpty()) throw NacreTypeError("$what needs at least one value")
        return l
    }

    private fun floats(v: Any?, what: String): FloatArray = list(v, what).let { l -> FloatArray(l.size) { float(l[it], what) } }
    private fun ints(v: Any?, what: String): IntArray = list(v, what).let { l -> IntArray(l.size) { int(l[it], what) } }
    private fun colors(v: Any?, what: String): IntArray = list(v, what).let { l -> IntArray(l.size) { color(l[it], what) } }

    private fun interpolatorArg(objects: List<Any?>, i: Int, where: String): TimeInterpolator? {
        val o = objects.getOrNull(i) ?: return null
        return o as? TimeInterpolator ?: throw NacreTypeError("$where: argument ${i + 1} must be an interpolator")
    }

    // Java floats in their shortest form (0.3f is written as 0.3)
    private fun num(f: Float): String = if (f.isFinite()) f.toString() else "null"

    private fun quote(s: String): String = "\"$s\""

    // ---- Color animations ----
    //
    // The values of ofArgb are Integers and cannot be told apart from ofInt, so we record which ones
    // are color animations; animatedValue is handed to JS wrapped as {"argb": n}, and JS writes it as
    // a CSS color string. After setFloatValues / setIntValues it no longer is one
    private val argbAnimators: MutableSet<ValueAnimator> = Collections.newSetFromMap(WeakHashMap())

    // ---- Constructing objects ----

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? = when (className) {
        "LinearInterpolator" -> LinearInterpolator()
        "AccelerateInterpolator" ->
            if (args.isEmpty()) AccelerateInterpolator() else AccelerateInterpolator(float(args[0], "factor"))
        "DecelerateInterpolator" ->
            if (args.isEmpty()) DecelerateInterpolator() else DecelerateInterpolator(float(args[0], "factor"))
        "AccelerateDecelerateInterpolator" -> AccelerateDecelerateInterpolator()
        "AnticipateInterpolator" ->
            if (args.isEmpty()) AnticipateInterpolator() else AnticipateInterpolator(float(args[0], "tension"))
        "OvershootInterpolator" ->
            if (args.isEmpty()) OvershootInterpolator() else OvershootInterpolator(float(args[0], "tension"))
        "AnticipateOvershootInterpolator" -> when (args.size) {
            0 -> AnticipateOvershootInterpolator()
            1 -> AnticipateOvershootInterpolator(float(args[0], "tension"))
            else -> AnticipateOvershootInterpolator(float(args[0], "tension"), float(args[1], "extraTension"))
        }
        "BounceInterpolator" -> BounceInterpolator()
        "CycleInterpolator" -> CycleInterpolator(float(args.getOrNull(0), "cycles"))
        "PathInterpolator" -> when (args.size) {
            2 -> PathInterpolator(float(args[0], "controlX"), float(args[1], "controlY"))
            4 -> PathInterpolator(float(args[0], "controlX1"), float(args[1], "controlY1"),
                                  float(args[2], "controlX2"), float(args[3], "controlY2"))
            else -> throw NacreTypeError("PathInterpolator expects 2 or 4 numbers")
        }
        // The first argument is the factory kind: empty (new ValueAnimator()), ofFloat / ofInt /
        // ofArgb
        "ValueAnimator" -> watched(valueAnimator(args))
        "ObjectAnimator" -> watched(objectAnimator(args, objects))
        // Animator and BaseInterpolator are abstract classes; ViewPropertyAnimator and the frame
        // clock are created by the system and the runtime
        else -> throw NacreTypeError("Illegal constructor: $className cannot be constructed")
    }

    private fun valueAnimator(args: List<*>): ValueAnimator = when (args.getOrNull(0)) {
        null -> ValueAnimator()
        "ofFloat" -> ValueAnimator.ofFloat(*floats(args.getOrNull(1), "ofFloat"))
        "ofInt" -> ValueAnimator.ofInt(*ints(args.getOrNull(1), "ofInt"))
        "ofArgb" -> ValueAnimator.ofArgb(*colors(args.getOrNull(1), "ofArgb")).also { argbAnimators.add(it) }
        else -> throw NacreTypeError("unknown ValueAnimator factory")
    }

    // ObjectAnimator.ofXxx(target, propertyName, ...values): args is [factory kind, target, property
    // name, values]; the target is in objects[1]
    private fun objectAnimator(args: List<*>, objects: List<Any?>): ObjectAnimator {
        val kind = args.getOrNull(0) ?: return ObjectAnimator()
        val target = objects.getOrNull(1) ?: throw NacreTypeError("$kind: argument 1 must be a native object")
        val property = args.getOrNull(2) as? String ?: throw NacreTypeError("$kind: propertyName must be a string")
        return when (kind) {
            "ofFloat" -> ObjectAnimator.ofFloat(target, property, *floats(args.getOrNull(3), "ofFloat"))
            "ofInt" -> ObjectAnimator.ofInt(target, property, *ints(args.getOrNull(3), "ofInt"))
            "ofArgb" -> ObjectAnimator.ofArgb(target, property, *colors(args.getOrNull(3), "ofArgb"))
                .also { argbAnimators.add(it) }
            else -> throw NacreTypeError("unknown ObjectAnimator factory")
        }
    }

    // An animator created by JS gets its listener as soon as it is created: start, end and the
    // others are always sent
    private fun <T : ValueAnimator> watched(a: T): T {
        a.addListener(object : Animator.AnimatorListener {
            override fun onAnimationStart(animation: Animator) = host.emitter.plain(animation, "start")
            override fun onAnimationEnd(animation: Animator) = host.emitter.plain(animation, "end")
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
        is ObjectAnimator -> readObjectAnimator(target, name) ?: readValueAnimator(target, name)
        is ValueAnimator -> readValueAnimator(target, name)
        is ViewPropertyAnimator -> when (name) {
            "duration" -> target.duration.toString()
            "startDelay" -> target.startDelay.toString()
            else -> null
        }
        else -> null
    }

    private fun readValueAnimator(a: ValueAnimator, name: String): String? = when (name) {
        "duration" -> a.duration.toString()
        "startDelay" -> a.startDelay.toString()
        "repeatCount" -> repeatCounts.name(a.repeatCount)?.let(::quote) ?: a.repeatCount.toString()
        "repeatMode" -> repeatModes.name(a.repeatMode)?.let(::quote)
            ?: throw IllegalStateException("unknown repeatMode ${a.repeatMode}")
        "totalDuration" -> if (a.totalDuration == Animator.DURATION_INFINITE) quote("infinite") else a.totalDuration.toString()
        "animatedValue" -> when (val v = a.animatedValue) {
            null -> "null"
            is Float -> num(v)
            is Int -> if (a in argbAnimators) "{\"argb\":${v.toLong() and 0xFFFFFFFFL}}" else v.toString()
            else -> "null"
        }
        "animatedFraction" -> num(a.animatedFraction)
        "currentPlayTime" -> a.currentPlayTime.toString()
        "isRunning" -> a.isRunning.toString()
        "isStarted" -> a.isStarted.toString()
        "isPaused" -> a.isPaused.toString()
        else -> null
    }

    private fun readObjectAnimator(a: ObjectAnimator, name: String): String? = when (name) {
        "propertyName" -> a.propertyName?.let { org.json.JSONObject.quote(it) } ?: "null"
        else -> null
    }

    // ---- Writing properties ----

    override fun write(target: Any, name: String, value: Any?): Boolean {
        when {
            target is ValueAnimator -> when (name) {
                // Negative values: Java throws IllegalArgumentException
                "duration" -> target.duration = long(value, name)
                "startDelay" -> target.startDelay = long(value, name)
                "repeatCount" -> target.repeatCount =
                    if (value is String) repeatCounts.forProperty(name, value) else int(value, name)
                "repeatMode" -> target.repeatMode = repeatModes.forProperty(name, value)
                "currentPlayTime" -> target.currentPlayTime = long(value, name)
                "propertyName" -> (target as? ObjectAnimator ?: return false).setPropertyName(
                    value as? String ?: throw NacreTypeError("$name must be a string"))
                else -> return false
            }
            target is ViewPropertyAnimator -> when (name) {
                "duration" -> target.duration = long(value, name)
                "startDelay" -> target.startDelay = long(value, name)
                else -> return false
            }
            else -> return false
        }
        return true
    }

    // ---- Methods ----

    // The "set to a value" and "add an amount" methods on ViewPropertyAnimator; each takes a single
    // float
    private val vpaMethods = setOf(
        "alpha", "alphaBy", "translationX", "translationXBy", "translationY", "translationYBy",
        "translationZ", "translationZBy", "x", "xBy", "y", "yBy", "z", "zBy",
        "scaleX", "scaleXBy", "scaleY", "scaleYBy", "rotation", "rotationBy",
        "rotationX", "rotationXBy", "rotationY", "rotationYBy")

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        when (target) {
            is TimeInterpolator -> {
                if (name != "getInterpolation") return null
                return num(target.getInterpolation(float(args.getOrNull(0), name)))
            }
            is ValueAnimator -> when (name) {
                "start" -> target.start()
                "cancel" -> target.cancel()
                "end" -> target.end()
                "pause" -> target.pause()
                "resume" -> target.resume()
                "reverse" -> target.reverse()
                "setCurrentFraction" -> target.setCurrentFraction(float(args.getOrNull(0), name))
                "setFloatValues" -> {
                    target.setFloatValues(*floats(args.getOrNull(0), name))
                    argbAnimators.remove(target)
                }
                "setIntValues" -> {
                    target.setIntValues(*ints(args.getOrNull(0), name))
                    argbAnimators.remove(target)
                }
                // For null, Java substitutes LinearInterpolator
                "setInterpolator" -> target.interpolator = interpolatorArg(objects, 0, name)
                "setAutoCancel" -> (target as? ObjectAnimator ?: return null).setAutoCancel(bool(args.getOrNull(0), name))
                "setTarget" -> (target as? ObjectAnimator ?: return null).target =
                    objects.getOrNull(0) ?: throw NacreTypeError("$name: argument 1 must be a native object")
                else -> return null
            }
            is ViewPropertyAnimator -> when (name) {
                in vpaMethods -> vpaCall(target, name, float(args.getOrNull(0), name))
                "setInterpolator" -> target.interpolator = interpolatorArg(objects, 0, name)
                "withLayer" -> target.withLayer()
                "start" -> target.start()
                "cancel" -> target.cancel()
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

    private fun vpaCall(a: ViewPropertyAnimator, name: String, v: Float) {
        when (name) {
            "alpha" -> a.alpha(v)
            "alphaBy" -> a.alphaBy(v)
            "translationX" -> a.translationX(v)
            "translationXBy" -> a.translationXBy(v)
            "translationY" -> a.translationY(v)
            "translationYBy" -> a.translationYBy(v)
            "translationZ" -> a.translationZ(v)
            "translationZBy" -> a.translationZBy(v)
            "x" -> a.x(v)
            "xBy" -> a.xBy(v)
            "y" -> a.y(v)
            "yBy" -> a.yBy(v)
            "z" -> a.z(v)
            "zBy" -> a.zBy(v)
            "scaleX" -> a.scaleX(v)
            "scaleXBy" -> a.scaleXBy(v)
            "scaleY" -> a.scaleY(v)
            "scaleYBy" -> a.scaleYBy(v)
            "rotation" -> a.rotation(v)
            "rotationBy" -> a.rotationBy(v)
            "rotationX" -> a.rotationX(v)
            "rotationXBy" -> a.rotationXBy(v)
            "rotationY" -> a.rotationY(v)
            "rotationYBy" -> a.rotationYBy(v)
        }
    }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? = when {
        // The same view returns the same one every time (View caches it itself)
        target is View && name == "animate" -> target.animate()
        target is ValueAnimator && name == "getInterpolator" -> target.interpolator
        target is ObjectAnimator && name == "getTarget" -> target.target
        target is ViewPropertyAnimator && name == "getInterpolator" -> target.interpolator
        else -> NOT_MINE
    }

    // ---- Events ----

    // ViewPropertyAnimator has only one listener slot (setListener); it is installed when someone
    // subscribes to start / end / cancel
    private val vpaSubscriptions = IdentityHashMap<ViewPropertyAnimator, MutableSet<String>>()

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        when (target) {
            is ValueAnimator -> {
                // The others are always sent; no subscription needed
                if (type != "update") return type in ANIMATOR_EVENTS
                if (on) target.addUpdateListener(updateListener) else target.removeUpdateListener(updateListener)
                return true
            }
            is ViewPropertyAnimator -> {
                if (type == "update") {
                    target.setUpdateListener(if (on) ValueAnimator.AnimatorUpdateListener {
                        host.emitter.plain(target, "update")
                    } else null)
                    return true
                }
                if (type !in VPA_EVENTS) return false
                val set = vpaSubscriptions.getOrPut(target) { HashSet() }
                if (on) set.add(type) else set.remove(type)
                if (set.isEmpty()) {
                    vpaSubscriptions.remove(target)
                    target.setListener(null)
                } else if (on && set.size == 1) {
                    target.setListener(vpaListener(target))
                }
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

    // The callback receives the ViewPropertyAnimator's internal Animator; the events are
    // dispatched on the ViewPropertyAnimator
    private fun vpaListener(owner: ViewPropertyAnimator) = object : Animator.AnimatorListener {
        override fun onAnimationStart(animation: Animator) = host.emitter.plain(owner, "start")
        override fun onAnimationEnd(animation: Animator) = host.emitter.plain(owner, "end")
        override fun onAnimationCancel(animation: Animator) = host.emitter.plain(owner, "cancel")
        override fun onAnimationRepeat(animation: Animator) {}
    }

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
        else Settings.Global.getFloat(host.activity.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f)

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
                host.activity.contentResolver.registerContentObserver(
                    Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE), false, observer)
                scaleListener = observer
            }
        } else {
            val l = scaleListener
            if (hasScaleApi && l is ValueAnimator.DurationScaleChangeListener) {
                ValueAnimator.unregisterDurationScaleChangeListener(l)
            } else if (l is ContentObserver) {
                host.activity.contentResolver.unregisterContentObserver(l)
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
            "durationScale" -> num(durationScale())
            "areAnimatorsEnabled" -> ValueAnimator.areAnimatorsEnabled().toString()
            else -> null
        }
    }

    override fun close() {
        Choreographer.getInstance().removeFrameCallback(frameCallback)
        watchDurationScale(false)
    }

    companion object {
        private val ANIMATOR_EVENTS = setOf("start", "end", "cancel", "repeat", "pause", "resume")
        private val VPA_EVENTS = setOf("start", "end", "cancel")
    }
}
