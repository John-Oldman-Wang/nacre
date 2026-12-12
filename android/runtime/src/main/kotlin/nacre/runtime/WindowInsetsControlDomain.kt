// Interactive window insets animation control:
// WindowInsetsController.controlWindowInsetsAnimation and WindowInsetsAnimationController.
// The JS side is in builtin/parts/63-insets-control.js. Units are dp (converted with the
// activity's density, captured when control begins).
package nacre.runtime

import android.app.Activity
import android.graphics.Insets
import android.os.Build
import android.os.CancellationSignal
import android.view.WindowInsets
import android.view.WindowInsetsAnimationControlListener
import android.view.WindowInsetsAnimationController
import android.view.animation.Interpolator
import org.json.JSONObject

internal class NacreWindowInsetsAnimationController(
    val controller: WindowInsetsAnimationController,
    val density: Double,
)

internal class WindowInsetsControlDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        NacreWindowInsetsController::class.java to "WindowInsetsController",
        NacreWindowInsetsAnimationController::class.java to "WindowInsetsAnimationController",
    )

    private class Session(
        val token: Int,
        val callId: Int,
        val density: Double,
        val cancellationSignal: CancellationSignal,
    ) {
        var wrapper: NacreWindowInsetsAnimationController? = null
        var settled = false
        var ended = false
    }

    private val sessions = HashMap<Int, Session>()

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is NacreWindowInsetsController || name != "controlWindowInsetsAnimation") return false
        try {
            controlAnimation(target, args, objects, callId)
        } catch (e: NacreTypeError) {
            host.settle.reject(callId, "TypeError", e.message ?: "")
        } catch (e: Exception) {
            host.settle.reject(callId, "AbortError", e.message ?: "")
        }
        return true
    }

    private fun controlAnimation(
        target: NacreWindowInsetsController,
        args: List<*>,
        objects: List<Any?>,
        callId: Int,
    ) {
        val activity = objects.getOrNull(0) as? Activity
            ?: throw NacreTypeError("controlWindowInsetsAnimation: expected an Activity")
        val typeNames = args.getOrNull(1) as? List<*>
            ?: throw NacreTypeError("controlWindowInsetsAnimation: expected an array of inset types")
        val mask = typeNames.fold(0) { acc, item ->
            val key = item as? String
                ?: throw NacreTypeError("controlWindowInsetsAnimation: expected inset type name")
            val bit = controllableTypes[key]
                ?: throw NacreTypeError("controlWindowInsetsAnimation: unsupported inset type $key")
            acc or bit
        }
        val duration = (args.getOrNull(2) as? Number)?.toLong()
            ?: throw NacreTypeError("controlWindowInsetsAnimation: expected duration")
        val interpolatorObj = objects.getOrNull(3)
        val interpolator = if (interpolatorObj == null) {
            null
        } else {
            interpolatorObj as? Interpolator
                ?: throw NacreTypeError("controlWindowInsetsAnimation: expected an Interpolator")
        }
        val token = (args.getOrNull(4) as? Number)?.toInt()
            ?: throw NacreTypeError("controlWindowInsetsAnimation: expected a token")

        if (activity.isDestroyed) {
            host.settle.reject(
                callId,
                "InvalidStateError",
                "Failed to execute 'controlWindowInsetsAnimation' on 'WindowInsetsController': the activity has been destroyed",
            )
            return
        }

        val insetsController = try {
            target.controller
        } catch (e: NacreTypeError) {
            host.settle.reject(callId, "InvalidStateError", e.message ?: "the activity's window is gone")
            return
        }

        val density = activity.resources.displayMetrics.density.toString().toDouble()
        val signal = CancellationSignal()
        val session = Session(token, callId, density, signal)
        sessions[token] = session

        val listener = object : WindowInsetsAnimationControlListener {
            override fun onReady(controller: WindowInsetsAnimationController, types: Int) {
                if (session.settled) {
                    if (!controller.isFinished && !controller.isCancelled) {
                        signal.cancel()
                    }
                    sessions.remove(token)
                    return
                }
                session.settled = true
                val wrapper = NacreWindowInsetsAnimationController(controller, density)
                session.wrapper = wrapper
                host.settle.obj(callId, wrapper)
            }

            override fun onFinished(controller: WindowInsetsAnimationController) {
                val wrapper = session.wrapper
                sessions.remove(token)
                if (wrapper != null && !session.ended) {
                    session.ended = true
                    host.emitter.plain(wrapper, "finish")
                }
            }

            override fun onCancelled(controller: WindowInsetsAnimationController?) {
                sessions.remove(token)
                val wrapper = session.wrapper
                if (wrapper == null) {
                    if (!session.settled) {
                        session.settled = true
                        host.settle.reject(
                            callId,
                            "AbortError",
                            "Failed to execute 'controlWindowInsetsAnimation' on 'WindowInsetsController': the animation request was cancelled",
                        )
                    }
                } else if (!session.ended) {
                    session.ended = true
                    host.emitter.plain(wrapper, "cancel")
                }
            }
        }

        try {
            insetsController.controlWindowInsetsAnimation(mask, duration, interpolator, signal, listener)
        } catch (e: IllegalStateException) {
            sessions.remove(token)
            if (!session.settled) {
                session.settled = true
                host.settle.reject(callId, "InvalidStateError", e.message ?: "the activity's window is not ready")
            }
        } catch (e: IllegalArgumentException) {
            sessions.remove(token)
            if (!session.settled) {
                session.settled = true
                host.settle.reject(callId, "AbortError", e.message ?: "invalid window insets control request")
            }
        }
    }

    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? {
        if (className != "@insetsControl" || name != "cancel") return null
        val token = (args.getOrNull(0) as? Number)?.toInt()
            ?: throw NacreTypeError("$name: expected a token")
        val session = sessions[token] ?: return "null"
        if (!session.settled) {
            session.settled = true
            sessions.remove(token)
        }
        session.cancellationSignal.cancel()
        return "null"
    }

    override fun read(target: Any, name: String): String? {
        if (target !is NacreWindowInsetsAnimationController) return null
        val c = target.controller
        val d = target.density
        return when (name) {
            "types" -> typesJson(c.types)
            "shownStateInsets" -> insetsArrayJson(c.shownStateInsets, d)
            "hiddenStateInsets" -> insetsArrayJson(c.hiddenStateInsets, d)
            "currentInsets" -> insetsArrayJson(c.currentInsets, d)
            "currentAlpha" -> num(c.currentAlpha).toString()
            "currentFraction" -> num(c.currentFraction).toString()
            "isReady" -> (!c.isFinished && !c.isCancelled).toString()
            "isFinished" -> c.isFinished.toString()
            "isCancelled" -> c.isCancelled.toString()
            "hasZeroInsetsException" ->
                (c.hiddenStateInsets == Insets.NONE && c.shownStateInsets == Insets.NONE).toString()
            else -> null
        }
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target !is NacreWindowInsetsAnimationController) return null
        val c = target.controller
        return when (name) {
            "setInsetsAndAlpha" -> {
                val left = (args.getOrNull(0) as? Number)?.toDouble()
                    ?: throw NacreTypeError("$name: expected left")
                val top = (args.getOrNull(1) as? Number)?.toDouble()
                    ?: throw NacreTypeError("$name: expected top")
                val right = (args.getOrNull(2) as? Number)?.toDouble()
                    ?: throw NacreTypeError("$name: expected right")
                val bottom = (args.getOrNull(3) as? Number)?.toDouble()
                    ?: throw NacreTypeError("$name: expected bottom")
                val alpha = (args.getOrNull(4) as? Number)?.toFloat()
                    ?: throw NacreTypeError("$name: expected alpha")
                val fraction = (args.getOrNull(5) as? Number)?.toFloat()
                    ?: throw NacreTypeError("$name: expected fraction")

                if (c.isFinished || c.isCancelled) {
                    return invalidState(name, "the animation controller is already finished or cancelled")
                }
                val d = target.density
                val insets = Insets.of(
                    Math.round(left * d).toInt(),
                    Math.round(top * d).toInt(),
                    Math.round(right * d).toInt(),
                    Math.round(bottom * d).toInt(),
                )
                try {
                    c.setInsetsAndAlpha(insets, alpha, fraction)
                    "null"
                } catch (e: IllegalStateException) {
                    invalidState(name, e.message ?: "the animation controller is no longer active")
                }
            }
            "finish" -> {
                val shown = args.getOrNull(0) as? Boolean
                    ?: throw NacreTypeError("$name: expected boolean")
                if (c.isFinished || c.isCancelled) {
                    return invalidState(name, "the animation controller is already finished or cancelled")
                }
                try {
                    c.finish(shown)
                    "null"
                } catch (e: IllegalStateException) {
                    invalidState(name, e.message ?: "the animation controller is no longer active")
                }
            }
            else -> null
        }
    }

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean =
        target is NacreWindowInsetsAnimationController && (type == "finish" || type == "cancel")

    override fun close() {
        for (session in sessions.values.toList()) {
            session.settled = true
            session.ended = true
            session.cancellationSignal.cancel()
        }
        sessions.clear()
    }

    private fun invalidState(method: String, message: String): String {
        val error = JSONObject()
            .put("name", "InvalidStateError")
            .put("message", "Failed to execute '$method' on 'WindowInsetsAnimationController': $message")
        return JSONObject().put("@error", error).toString()
    }

    private fun num(f: Float): Double = f.toString().toDouble()

    private fun insetsArrayJson(insets: Insets, density: Double): String =
        "[${insets.left / density},${insets.top / density},${insets.right / density},${insets.bottom / density}]"

    private fun typesJson(mask: Int): String = allTypes
        .filter { (_, bit) -> mask and bit != 0 }
        .joinToString(",", "[", "]") { (name, _) -> "\"$name\"" }

    private companion object {
        val controllableTypes = mapOf(
            "statusBars" to WindowInsets.Type.statusBars(),
            "navigationBars" to WindowInsets.Type.navigationBars(),
            "captionBar" to WindowInsets.Type.captionBar(),
            "systemBars" to WindowInsets.Type.systemBars(),
            "ime" to WindowInsets.Type.ime(),
        )

        val allTypes: List<Pair<String, Int>> = buildList {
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
    }
}
