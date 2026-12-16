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

internal object BiometricCodes {
    const val BIOMETRIC_SUCCESS = BiometricManager.BIOMETRIC_SUCCESS
    const val BIOMETRIC_ERROR_HW_UNAVAILABLE = BiometricManager.BIOMETRIC_ERROR_HW_UNAVAILABLE
    const val BIOMETRIC_ERROR_NONE_ENROLLED = BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED
    const val BIOMETRIC_ERROR_NO_HARDWARE = BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE
    const val BIOMETRIC_ERROR_SECURITY_UPDATE_REQUIRED = BiometricManager.BIOMETRIC_ERROR_SECURITY_UPDATE_REQUIRED
    const val BIOMETRIC_ERROR_IDENTITY_CHECK_NOT_ACTIVE = BiometricManager.BIOMETRIC_ERROR_IDENTITY_CHECK_NOT_ACTIVE
    const val BIOMETRIC_ERROR_NOT_ENABLED_FOR_APPS = BiometricManager.BIOMETRIC_ERROR_NOT_ENABLED_FOR_APPS
    const val BIOMETRIC_NO_AUTHENTICATION = BiometricManager.BIOMETRIC_NO_AUTHENTICATION

    const val BIOMETRIC_ERROR_HW_NOT_PRESENT = BiometricPrompt.BIOMETRIC_ERROR_HW_NOT_PRESENT
    const val BIOMETRIC_ERROR_CANCELED = BiometricPrompt.BIOMETRIC_ERROR_CANCELED

    const val AUTHENTICATOR_BIOMETRIC_STRONG = Authenticators.BIOMETRIC_STRONG
    const val AUTHENTICATOR_BIOMETRIC_WEAK = Authenticators.BIOMETRIC_WEAK
    const val AUTHENTICATOR_DEVICE_CREDENTIAL = Authenticators.DEVICE_CREDENTIAL
    const val AUTHENTICATOR_IDENTITY_CHECK = Authenticators.IDENTITY_CHECK

    const val BIOMETRIC_ACQUIRED_GOOD = BiometricPrompt.BIOMETRIC_ACQUIRED_GOOD
    const val BIOMETRIC_ACQUIRED_PARTIAL = BiometricPrompt.BIOMETRIC_ACQUIRED_PARTIAL
    const val BIOMETRIC_ACQUIRED_INSUFFICIENT = BiometricPrompt.BIOMETRIC_ACQUIRED_INSUFFICIENT
    const val BIOMETRIC_ACQUIRED_IMAGER_DIRTY = BiometricPrompt.BIOMETRIC_ACQUIRED_IMAGER_DIRTY
    const val BIOMETRIC_ACQUIRED_TOO_SLOW = BiometricPrompt.BIOMETRIC_ACQUIRED_TOO_SLOW
    const val BIOMETRIC_ACQUIRED_TOO_FAST = BiometricPrompt.BIOMETRIC_ACQUIRED_TOO_FAST
    // BIOMETRIC_ACQUIRED_VENDOR (6) is hidden in the SDK; vendor codes beyond it map here too
    const val BIOMETRIC_ACQUIRED_VENDOR = 6
    const val UNKNOWN_ERROR = -1
}

internal data class BiometricStringsData(
    val buttonLabel: String?,
    val promptMessage: String?,
    val settingName: String?,
)

internal data class BiometricPromptConfig(
    val title: String,
    val subtitle: String?,
    val description: String?,
    val negativeButtonText: String?,
    val allowedAuthenticators: Int,
    val isConfirmationRequired: Boolean,
)

internal interface PromptCallbacks {
    fun onSucceeded(authenticationType: String)
    fun onError(errorCode: Int, message: String)
    fun onFailed()
    fun onHelp(helpCode: Int, helpString: String)
}

internal interface BiometricService {
    fun canAuthenticate(authenticatorsMask: Int): Int
    fun getStrings(authenticatorsMask: Int): BiometricStringsData?
    fun getLastAuthenticationTime(authenticatorsMask: Int): Long
    fun startPrompt(hostActivity: Any, config: BiometricPromptConfig, callbacks: PromptCallbacks): () -> Unit
}

internal class BiometricCoordinator(
    private val settle: Settle,
    private val emitter: NativeBridge.Emitter,
    private val managerTarget: Any,
    private val serviceProvider: () -> BiometricService?,
    private val authenticators: EnumTable<Int>,
    private val helpCodes: EnumTable<Int>,
    private val sdkIntProvider: () -> Int = { Build.VERSION.SDK_INT },
    private val elapsedRealtimeMsProvider: () -> Double = { SystemClock.elapsedRealtimeNanos() / 1e6 },
) {
    // Cached once resolved so repeated calls don't re-query the system service lookup
    private var serviceResolved = false
    private var cachedService: BiometricService? = null

    private fun service(): BiometricService? {
        if (!serviceResolved) {
            cachedService = serviceProvider()
            serviceResolved = true
        }
        return cachedService
    }

    // An array of authenticator names -> Java's bit mask
    private fun mask(value: Any?, where: String): Int {
        val list = value as? List<*> ?: throw NacreTypeError("$where: expected an array of authenticator names")
        if (list.isEmpty()) throw NacreTypeError("$where: expected at least one authenticator name")
        return list.fold(0) { acc, name -> acc or authenticators.forArgument(where, name) }
    }

    private fun text(value: String?): Any = value ?: JSONObject.NULL

    fun call(name: String, args: List<*>): String? = when (name) {
        "canAuthenticate" -> {
            val allowed = mask(args.getOrNull(0), name)
            val status = service()?.canAuthenticate(allowed) ?: BiometricCodes.BIOMETRIC_ERROR_NO_HARDWARE
            JSONObject.quote(canAuthenticateName(status))
        }
        "getStrings" -> {
            if (sdkIntProvider() < 31) {
                null
            } else {
                val allowed = mask(args.getOrNull(0), name)
                val strings = service()?.getStrings(allowed)
                JSONObject()
                    .put("buttonLabel", text(strings?.buttonLabel))
                    .put("promptMessage", text(strings?.promptMessage))
                    .put("settingName", text(strings?.settingName))
                    .toString()
            }
        }
        // How long ago (milliseconds) the last successful authentication was, or null. Java gives
        // a time on SystemClock.elapsedRealtime (which counts deep sleep); JS subtracts this from
        // performance.now(), so the two clocks never have to be lined up
        "getLastAuthenticationTime" -> {
            if (sdkIntProvider() < 35) {
                null
            } else {
                val allowed = mask(args.getOrNull(0), name)
                val time = service()?.getLastAuthenticationTime(allowed) ?: BiometricCodes.BIOMETRIC_NO_AUTHENTICATION
                if (time == BiometricCodes.BIOMETRIC_NO_AUTHENTICATION) "null"
                else (elapsedRealtimeMsProvider() - time).toString()
            }
        }
        "cancelAuthentication" -> {
            val token = (args.getOrNull(0) as? Number)?.toInt() ?: throw NacreTypeError("$name: expected a token")
            sessions[token]?.cancel()
            "null"
        }
        else -> null
    }

    private fun canAuthenticateName(result: Int): String = when (result) {
        BiometricCodes.BIOMETRIC_SUCCESS -> "success"
        BiometricCodes.BIOMETRIC_ERROR_HW_UNAVAILABLE -> "errorHwUnavailable"
        BiometricCodes.BIOMETRIC_ERROR_NONE_ENROLLED -> "errorNoneEnrolled"
        BiometricCodes.BIOMETRIC_ERROR_NO_HARDWARE -> "errorNoHardware"
        BiometricCodes.BIOMETRIC_ERROR_SECURITY_UPDATE_REQUIRED -> "errorSecurityUpdateRequired"
        BiometricCodes.BIOMETRIC_ERROR_IDENTITY_CHECK_NOT_ACTIVE -> "errorIdentityCheckNotActive"
        BiometricCodes.BIOMETRIC_ERROR_NOT_ENABLED_FOR_APPS -> "errorNotEnabledForApps"
        // A code from a newer Android than this runtime knows
        else -> "errorUnknown"
    }

    // Authentications showing a dialog, by token
    private val sessions = HashMap<Int, Session>()

    internal fun activeSessionCount(): Int = sessions.size

    fun authenticateWithHost(hostActivity: Any, options: Map<*, *>, token: Int, callId: Int) {
        val name = "authenticate"
        val title = options["title"] as? String ?: throw NacreTypeError("$name: title is required")
        if (title.isEmpty()) throw NacreTypeError("$name: title is empty")
        val allowed = mask(options["allowedAuthenticators"], name)
        val negative = options["negativeButtonText"] as? String
        val allowsCredential = (allowed and BiometricCodes.AUTHENTICATOR_DEVICE_CREDENTIAL) != 0
        if (allowsCredential && negative != null) {
            throw NacreTypeError("$name: negativeButtonText cannot be set when deviceCredential is allowed")
        }
        if (!allowsCredential && negative.isNullOrEmpty()) {
            throw NacreTypeError("$name: negativeButtonText is required unless deviceCredential is allowed")
        }

        val svc = service()
        if (svc == null) {
            settle.json(callId, errorPayload(BiometricCodes.BIOMETRIC_ERROR_HW_NOT_PRESENT, "Biometric hardware is not available"))
            return
        }

        val config = BiometricPromptConfig(
            title = title,
            subtitle = options["subtitle"] as? String,
            description = options["description"] as? String,
            negativeButtonText = negative,
            allowedAuthenticators = allowed,
            isConfirmationRequired = options["isConfirmationRequired"] as? Boolean ?: true,
        )
        Session(token, callId).start(svc, hostActivity, config)
    }

    // One authentication: the dialog, its cancellation handle, and its settlement guard.
    // It ends once: succeeded, failed, cancelled by JS, or the activity destroyed
    private inner class Session(
        private val token: Int,
        private val callId: Int,
    ) {
        private var cancelPrompt: (() -> Unit)? = null
        private var settled = false

        fun start(service: BiometricService, hostActivity: Any, config: BiometricPromptConfig) {
            sessions[token] = this
            try {
                cancelPrompt = service.startPrompt(
                    hostActivity,
                    config,
                    object : PromptCallbacks {
                        override fun onSucceeded(authenticationType: String) {
                            end { settle.json(callId, JSONObject().put("authenticationType", authenticationType).toString()) }
                        }

                        override fun onError(errorCode: Int, message: String) {
                            fail(errorCode, message)
                        }

                        override fun onFailed() {
                            if (!settled) notice(JSONObject().put("token", token).put("kind", "failed"))
                        }

                        override fun onHelp(helpCode: Int, helpString: String) {
                            if (settled) return
                            notice(
                                JSONObject()
                                    .put("token", token)
                                    .put("kind", "help")
                                    .put("helpCode", helpCodes.name(helpCode) ?: "acquiredVendor")
                                    .put("helpString", helpString),
                            )
                        }
                    },
                )
            } catch (e: IllegalArgumentException) {
                end { settle.reject(callId, "TypeError", "authenticate: ${e.message}") }
            } catch (e: Exception) {
                fail(BiometricCodes.UNKNOWN_ERROR, e.toString())
            }
        }

        // Cancelled by JS (the signal was aborted): JS has already rejected, and ignores this
        // settlement; Java's own answer afterwards, the canceled error, goes nowhere
        fun cancel() {
            fail(BiometricCodes.BIOMETRIC_ERROR_CANCELED, "The authentication was cancelled")
            cancelPrompt?.invoke()
        }

        fun fail(code: Int, message: String) {
            end { settle.json(callId, errorPayload(code, message)) }
        }

        private fun notice(json: JSONObject) {
            emitter.json(managerTarget, NOTICE_EVENT, json.toString(), NOTICE_CLASS)
        }

        private inline fun end(body: () -> Unit) {
            if (settled) return
            settled = true
            sessions.remove(token)
            body()
        }
    }

    private fun errorPayload(code: Int, message: String): String {
        val (errorName, domName) = errorOf(code)
        val error = JSONObject().put("name", domName).put("code", errorName).put("message", message)
        return JSONObject().put("@error", error).toString()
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

    fun close() {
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

private class SystemBiometricService(
    private val app: Application,
    private val manager: BiometricManager,
) : BiometricService {

    override fun canAuthenticate(authenticatorsMask: Int): Int =
        manager.canAuthenticate(authenticatorsMask)

    override fun getStrings(authenticatorsMask: Int): BiometricStringsData? {
        if (Build.VERSION.SDK_INT < 31) return null
        val strings = manager.getStrings(authenticatorsMask) ?: return null
        return BiometricStringsData(
            buttonLabel = strings.buttonLabel?.toString(),
            promptMessage = strings.promptMessage?.toString(),
            settingName = strings.settingName?.toString(),
        )
    }

    override fun getLastAuthenticationTime(authenticatorsMask: Int): Long {
        if (Build.VERSION.SDK_INT < 35) return BiometricManager.BIOMETRIC_NO_AUTHENTICATION
        return manager.getLastAuthenticationTime(authenticatorsMask)
    }

    override fun startPrompt(hostActivity: Any, config: BiometricPromptConfig, callbacks: PromptCallbacks): () -> Unit {
        val activity = hostActivity as Activity
        if (activity.isDestroyed) {
            callbacks.onError(BiometricPrompt.BIOMETRIC_ERROR_CANCELED, "The activity was destroyed")
            return {}
        }

        val signal = CancellationSignal()
        val builder = BiometricPrompt.Builder(activity)
            .setTitle(config.title)
            .setAllowedAuthenticators(config.allowedAuthenticators)
            .setConfirmationRequired(config.isConfirmationRequired)
        config.subtitle?.let { builder.setSubtitle(it) }
        config.description?.let { builder.setDescription(it) }
        config.negativeButtonText?.let { text ->
            builder.setNegativeButton(text, app.mainExecutor) { _, _ ->
                callbacks.onError(NEGATIVE_BUTTON, "The user pressed the negative button")
            }
        }
        val prompt = builder.build()

        var observerRemoved = false
        lateinit var observer: LifecycleEventObserver
        fun removeObserver() {
            if (observerRemoved) return
            observerRemoved = true
            (activity as? LifecycleOwner)?.lifecycle?.removeObserver(observer)
        }
        observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_DESTROY) {
                removeObserver()
                signal.cancel()
                callbacks.onError(BiometricPrompt.BIOMETRIC_ERROR_CANCELED, "The activity was destroyed")
            }
        }

        (activity as? LifecycleOwner)?.lifecycle?.addObserver(observer)
        try {
            prompt.authenticate(signal, app.mainExecutor, object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    removeObserver()
                    val type = if (result.authenticationType == BiometricPrompt.AUTHENTICATION_RESULT_TYPE_DEVICE_CREDENTIAL) {
                        "deviceCredential"
                    } else {
                        "biometric"
                    }
                    callbacks.onSucceeded(type)
                }

                override fun onAuthenticationError(errorCode: Int, errString: CharSequence?) {
                    removeObserver()
                    callbacks.onError(errorCode, errString?.toString() ?: "")
                }

                override fun onAuthenticationFailed() {
                    callbacks.onFailed()
                }

                override fun onAuthenticationHelp(helpCode: Int, helpString: CharSequence?) {
                    callbacks.onHelp(helpCode, helpString?.toString() ?: "")
                }
            })
        } catch (e: Exception) {
            removeObserver()
            throw e
        }

        return {
            removeObserver()
            signal.cancel()
        }
    }

    companion object {
        private const val NEGATIVE_BUTTON = 13

        fun from(app: Application): BiometricService? =
            app.getSystemService(BiometricManager::class.java)?.let { SystemBiometricService(app, it) }
    }
}

internal class BiometricDomain(host: DomainHost) : Domain(host) {

    // Always non-null handle exposed to JS as BiometricManager even when the OS service is absent
    private class BiometricManagerHandle

    private val managerHandle = BiometricManagerHandle()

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

    // The hints shown while the sensor reads (onAuthenticationHelp)
    private val helpCodes = EnumTable(
        "acquiredGood" to BiometricPrompt.BIOMETRIC_ACQUIRED_GOOD,
        "acquiredPartial" to BiometricPrompt.BIOMETRIC_ACQUIRED_PARTIAL,
        "acquiredInsufficient" to BiometricPrompt.BIOMETRIC_ACQUIRED_INSUFFICIENT,
        "acquiredImagerDirty" to BiometricPrompt.BIOMETRIC_ACQUIRED_IMAGER_DIRTY,
        "acquiredTooSlow" to BiometricPrompt.BIOMETRIC_ACQUIRED_TOO_SLOW,
        "acquiredTooFast" to BiometricPrompt.BIOMETRIC_ACQUIRED_TOO_FAST,
        "acquiredVendor" to BiometricCodes.BIOMETRIC_ACQUIRED_VENDOR,
    )

    private val coordinator = BiometricCoordinator(
        settle = host.settle,
        emitter = host.emitter,
        managerTarget = managerHandle,
        serviceProvider = { SystemBiometricService.from(host.app) },
        authenticators = authenticators,
        helpCodes = helpCodes,
    )

    override val classes: Map<Class<*>, String> = mapOf(
        Application::class.java to "Application",
        BiometricManagerHandle::class.java to "BiometricManager",
    )

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "biometricAuthenticator" to authenticators,
        "biometricHelpCode" to helpCodes,
    )

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Application && name == "biometricManager") return managerHandle
        return NOT_MINE
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target !== managerHandle) return null
        return coordinator.call(name, args)
    }

    // An exception thrown from callAsync would leave the Promise pending forever: every failure
    // settles it instead
    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !== managerHandle || name != "authenticate") return false
        try {
            val activity = objects.getOrNull(0) as? Activity ?: throw NacreTypeError("$name: expected an Activity")
            val options = args.getOrNull(1) as? Map<*, *> ?: throw NacreTypeError("$name: expected options")
            val token = (args.getOrNull(2) as? Number)?.toInt() ?: throw NacreTypeError("$name: expected a token")
            coordinator.authenticateWithHost(activity, options, token, callId)
        } catch (e: NacreTypeError) {
            host.settle.reject(callId, "TypeError", e.message ?: "")
        } catch (e: Exception) {
            val error = JSONObject().put("name", "UnknownError").put("code", "unknown").put("message", e.toString())
            host.settle.json(callId, JSONObject().put("@error", error).toString())
        }
        return true
    }

    override fun close() {
        coordinator.close()
    }
}
