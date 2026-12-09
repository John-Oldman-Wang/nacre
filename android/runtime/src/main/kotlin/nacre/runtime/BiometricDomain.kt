// Biometric authentication: application.biometricManager (BiometricManager) and the system's
// biometric dialog (BiometricPrompt). The JS side is in builtin/parts/57-biometric.js.
//
// The system's own android.hardware.biometrics (complete from Android 11), not AndroidX's biometric
// library. BiometricPrompt is a JS class that only keeps its options; the Java prompt is built here
// when authenticate is called, because Java's builder needs the activity the dialog is shown over.
//
// JS has already converted and checked the arguments (names, required options, the declared
// USE_BIOMETRIC permission); this side only validates.
//
// An authentication is identified by a token JS chooses. Its two progress notices (failed, help)
// are dispatched on the manager as the internal event @biometric carrying the token, and JS forwards
// them to the prompt; the result settles the Promise: { authenticationType } on success,
// {"@error": { name, code, message }} on failure (JS turns it into a DOMException whose cause is an
// Error named BiometricPromptError). Both are posted to the main thread's queue in the order they
// happen, so the notices always arrive before the result.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricManager.Authenticators
import android.hardware.biometrics.BiometricPrompt
import android.os.Build
import android.os.CancellationSignal
import android.os.SystemClock
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.LifecycleOwner
import org.json.JSONObject

internal class BiometricDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Application::class.java to "Application",
        BiometricManager::class.java to "BiometricManager",
    )

    // What can authenticate. LESS_THAN_STRONG (Android 17) is not here: it is 0, a strength that
    // getBiometricSensorStrengths reports, not something to ask for
    private val authenticators: EnumTable<Int> = run {
        val list = mutableListOf(
            "biometricStrong" to Authenticators.BIOMETRIC_STRONG,
            "biometricWeak" to Authenticators.BIOMETRIC_WEAK,
            "deviceCredential" to Authenticators.DEVICE_CREDENTIAL,
        )
        if (Build.VERSION.SDK_INT >= 36) list += "identityCheck" to Authenticators.IDENTITY_CHECK
        EnumTable(*list.toTypedArray())
    }

    // The hints shown while the sensor reads (onAuthenticationHelp). BIOMETRIC_ACQUIRED_VENDOR (6)
    // is hidden in the SDK; vendor codes beyond it are reported as acquiredVendor too
    private val helpCodes = EnumTable(
        "acquiredGood" to BiometricPrompt.BIOMETRIC_ACQUIRED_GOOD,
        "acquiredPartial" to BiometricPrompt.BIOMETRIC_ACQUIRED_PARTIAL,
        "acquiredInsufficient" to BiometricPrompt.BIOMETRIC_ACQUIRED_INSUFFICIENT,
        "acquiredImagerDirty" to BiometricPrompt.BIOMETRIC_ACQUIRED_IMAGER_DIRTY,
        "acquiredTooSlow" to BiometricPrompt.BIOMETRIC_ACQUIRED_TOO_SLOW,
        "acquiredTooFast" to BiometricPrompt.BIOMETRIC_ACQUIRED_TOO_FAST,
        "acquiredVendor" to 6,
    )

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "biometricAuthenticator" to authenticators,
        "biometricHelpCode" to helpCodes,
    )

    private val manager: BiometricManager by lazy {
        host.app.getSystemService(BiometricManager::class.java)
    }

    // An array of authenticator names -> Java's bit mask
    private fun mask(value: Any?, where: String): Int {
        val list = value as? List<*> ?: throw NacreTypeError("$where: expected an array of authenticator names")
        if (list.isEmpty()) throw NacreTypeError("$where: expected at least one authenticator name")
        return list.fold(0) { acc, name -> acc or authenticators.forArgument(where, name) }
    }

    private fun text(value: CharSequence?): Any = value?.toString() ?: JSONObject.NULL

    // ---- The manager ----

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Application && name == "biometricManager") return manager
        return NOT_MINE
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target !is BiometricManager) return null
        return when (name) {
            "canAuthenticate" -> JSONObject.quote(canAuthenticateName(target.canAuthenticate(mask(args.getOrNull(0), name))))
            "getStrings" -> {
                if (Build.VERSION.SDK_INT < 31) return null
                val strings = target.getStrings(mask(args.getOrNull(0), name))
                JSONObject()
                    .put("buttonLabel", text(strings.buttonLabel))
                    .put("promptMessage", text(strings.promptMessage))
                    .put("settingName", text(strings.settingName))
                    .toString()
            }
            // How long ago (milliseconds) the last successful authentication was, or null. Java gives
            // a time on SystemClock.elapsedRealtime (which counts deep sleep); JS subtracts this from
            // performance.now(), so the two clocks never have to be lined up
            "getLastAuthenticationTime" -> {
                if (Build.VERSION.SDK_INT < 35) return null
                val time = target.getLastAuthenticationTime(mask(args.getOrNull(0), name))
                if (time == BiometricManager.BIOMETRIC_NO_AUTHENTICATION) "null"
                else (SystemClock.elapsedRealtimeNanos() / 1e6 - time).toString()
            }
            "cancelAuthentication" -> {
                val token = (args.getOrNull(0) as? Number)?.toInt() ?: throw NacreTypeError("$name: expected a token")
                sessions[token]?.cancel()
                "null"
            }
            else -> null
        }
    }

    private fun canAuthenticateName(result: Int): String = when (result) {
        BiometricManager.BIOMETRIC_SUCCESS -> "success"
        BiometricManager.BIOMETRIC_ERROR_HW_UNAVAILABLE -> "errorHwUnavailable"
        BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED -> "errorNoneEnrolled"
        BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE -> "errorNoHardware"
        BiometricManager.BIOMETRIC_ERROR_SECURITY_UPDATE_REQUIRED -> "errorSecurityUpdateRequired"
        BiometricManager.BIOMETRIC_ERROR_IDENTITY_CHECK_NOT_ACTIVE -> "errorIdentityCheckNotActive"
        BiometricManager.BIOMETRIC_ERROR_NOT_ENABLED_FOR_APPS -> "errorNotEnabledForApps"
        // A code from a newer Android than this runtime knows
        else -> "errorUnknown"
    }

    // ---- Authenticating ----

    // Authentications showing a dialog, by token
    private val sessions = HashMap<Int, Session>()

    // An exception thrown from callAsync would leave the Promise pending forever: every failure
    // settles it instead
    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is BiometricManager || name != "authenticate") return false
        try {
            authenticate(args, objects, callId)
        } catch (e: NacreTypeError) {
            host.settle.reject(callId, "TypeError", e.message ?: "")
        } catch (e: Exception) {
            val error = JSONObject().put("name", "UnknownError").put("code", "unknown").put("message", e.toString())
            host.settle.json(callId, JSONObject().put("@error", error).toString())
        }
        return true
    }

    private fun authenticate(args: List<*>, objects: List<Any?>, callId: Int) {
        val name = "authenticate"
        val activity = objects.getOrNull(0) as? Activity ?: throw NacreTypeError("$name: expected an Activity")
        val options = args.getOrNull(1) as? Map<*, *> ?: throw NacreTypeError("$name: expected options")
        val token = (args.getOrNull(2) as? Number)?.toInt() ?: throw NacreTypeError("$name: expected a token")

        val title = options["title"] as? String ?: throw NacreTypeError("$name: title is required")
        val allowed = mask(options["allowedAuthenticators"], name)
        val negative = options["negativeButtonText"] as? String
        val builder = BiometricPrompt.Builder(activity)
            .setTitle(title)
            .setAllowedAuthenticators(allowed)
            .setConfirmationRequired(options["isConfirmationRequired"] as? Boolean ?: true)
        (options["subtitle"] as? String)?.let { builder.setSubtitle(it) }
        (options["description"] as? String)?.let { builder.setDescription(it) }

        val session = Session(activity, token, callId)
        if (negative != null) {
            builder.setNegativeButton(negative, host.app.mainExecutor) { _, _ ->
                session.fail(NEGATIVE_BUTTON, "The user pressed the negative button")
            }
        }
        // Java checks the combination again (a negative button with deviceCredential, a missing
        // title): IllegalArgumentException, raised here before anything is shown
        val prompt = try {
            builder.build()
        } catch (e: IllegalArgumentException) {
            throw NacreTypeError("$name: ${e.message}")
        }
        session.start(prompt)
    }

    // One authentication: the dialog, its cancellation signal, and the activity it is shown over.
    // It ends once: succeeded, failed, cancelled by JS, or the activity destroyed
    private inner class Session(
        private val activity: Activity,
        private val token: Int,
        private val callId: Int,
    ) {
        private val signal = CancellationSignal()
        private var settled = false
        private val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_DESTROY) {
                signal.cancel()
                fail(BiometricPrompt.BIOMETRIC_ERROR_CANCELED, "The activity was destroyed")
            }
        }

        fun start(prompt: BiometricPrompt) {
            if (activity.isDestroyed) {
                fail(BiometricPrompt.BIOMETRIC_ERROR_CANCELED, "The activity was destroyed")
                return
            }
            sessions[token] = this
            (activity as? LifecycleOwner)?.lifecycle?.addObserver(observer)
            prompt.authenticate(signal, host.app.mainExecutor, object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    val type = if (result.authenticationType == BiometricPrompt.AUTHENTICATION_RESULT_TYPE_DEVICE_CREDENTIAL) {
                        "deviceCredential"
                    } else {
                        "biometric"
                    }
                    end { host.settle.json(callId, JSONObject().put("authenticationType", type).toString()) }
                }

                override fun onAuthenticationError(errorCode: Int, errString: CharSequence?) {
                    fail(errorCode, errString?.toString() ?: "")
                }

                override fun onAuthenticationFailed() {
                    if (!settled) notice(JSONObject().put("token", token).put("kind", "failed"))
                }

                override fun onAuthenticationHelp(helpCode: Int, helpString: CharSequence?) {
                    if (settled) return
                    notice(
                        JSONObject()
                            .put("token", token)
                            .put("kind", "help")
                            .put("helpCode", helpCodes.name(helpCode) ?: "acquiredVendor")
                            .put("helpString", helpString?.toString() ?: ""),
                    )
                }
            })
        }

        // Cancelled by JS (the signal was aborted): JS has already rejected, and ignores this
        // settlement; Java's own answer afterwards, the canceled error, goes nowhere
        fun cancel() {
            fail(BiometricPrompt.BIOMETRIC_ERROR_CANCELED, "The authentication was cancelled")
            signal.cancel()
        }

        fun fail(code: Int, message: String) {
            val (errorName, domName) = errorOf(code)
            val error = JSONObject().put("name", domName).put("code", errorName).put("message", message)
            end { host.settle.json(callId, JSONObject().put("@error", error).toString()) }
        }

        private fun notice(json: JSONObject) {
            host.emitter.json(manager, NOTICE_EVENT, json.toString(), NOTICE_CLASS)
        }

        private inline fun end(body: () -> Unit) {
            if (settled) return
            settled = true
            sessions.remove(token)
            (activity as? LifecycleOwner)?.lifecycle?.removeObserver(observer)
            body()
        }
    }

    // Java's error code -> (the code JS sees, the DOMException name)
    private fun errorOf(code: Int): Pair<String, String> = when (code) {
        BiometricPrompt.BIOMETRIC_ERROR_HW_UNAVAILABLE -> "hwUnavailable" to "NotSupportedError"
        BiometricPrompt.BIOMETRIC_ERROR_UNABLE_TO_PROCESS -> "unableToProcess" to "UnknownError"
        BiometricPrompt.BIOMETRIC_ERROR_TIMEOUT -> "timeout" to "TimeoutError"
        BiometricPrompt.BIOMETRIC_ERROR_NO_SPACE -> "noSpace" to "UnknownError"
        BiometricPrompt.BIOMETRIC_ERROR_CANCELED -> "canceled" to "AbortError"
        BiometricPrompt.BIOMETRIC_ERROR_LOCKOUT -> "lockout" to "NotAllowedError"
        BiometricPrompt.BIOMETRIC_ERROR_VENDOR -> "vendor" to "UnknownError"
        BiometricPrompt.BIOMETRIC_ERROR_LOCKOUT_PERMANENT -> "lockoutPermanent" to "NotAllowedError"
        BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED -> "userCanceled" to "NotAllowedError"
        BiometricPrompt.BIOMETRIC_ERROR_NO_BIOMETRICS -> "noBiometrics" to "NotSupportedError"
        BiometricPrompt.BIOMETRIC_ERROR_HW_NOT_PRESENT -> "hwNotPresent" to "NotSupportedError"
        NEGATIVE_BUTTON -> "negativeButton" to "NotAllowedError"
        BiometricPrompt.BIOMETRIC_ERROR_NO_DEVICE_CREDENTIAL -> "noDeviceCredential" to "NotSupportedError"
        BiometricPrompt.BIOMETRIC_ERROR_SECURITY_UPDATE_REQUIRED -> "securityUpdateRequired" to "NotSupportedError"
        BiometricPrompt.BIOMETRIC_ERROR_IDENTITY_CHECK_NOT_ACTIVE -> "identityCheckNotActive" to "NotSupportedError"
        BiometricPrompt.BIOMETRIC_ERROR_NOT_ENABLED_FOR_APPS -> "notEnabledForApps" to "NotSupportedError"
        else -> "unknown" to "UnknownError"
    }

    override fun close() {
        for (session in sessions.values.toList()) session.cancel()
    }

    companion object {
        // BIOMETRIC_ERROR_NEGATIVE_BUTTON (13): hidden in the SDK, where the negative button calls
        // its listener instead; both end up here
        private const val NEGATIVE_BUTTON = 13
        private const val NOTICE_EVENT = "@biometric"
        private const val NOTICE_CLASS = "@BiometricNotice"
    }
}
