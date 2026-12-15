package nacre.push

import android.app.Activity
import android.app.Application
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.activity.ComponentActivity
import androidx.core.util.Consumer
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.RemoteMessage
import nacre.runtime.NativeModule
import nacre.runtime.NativeModuleException
import nacre.runtime.NativeModulePromise
import java.io.FileNotFoundException
import java.lang.ref.WeakReference
import java.util.Collections
import java.util.IdentityHashMap
import java.util.WeakHashMap

internal object PushState {
    private const val ASSET_PATH = "app/google-services.json"
    private const val SYSTEM_UI = "com.android.systemui"
    private const val MAX_QUEUED_EVENTS = 50

    private val appLock = Any()
    private val stateLock = Any()
    private val mainHandler = Handler(Looper.getMainLooper())

    private var installed = false
    private val consumedIntents: MutableSet<Intent> =
        Collections.synchronizedSet(Collections.newSetFromMap(IdentityHashMap()))
    private val intentListeners = WeakHashMap<Activity, Consumer<Intent>>()

    private var initialTap: Map<String, Any?>? = null
    private var initialConsumed = false

    @Volatile
    private var module: NativeModule? = null

    private val queuedEvents = ArrayDeque<Pair<String, Any?>>()

    fun install(app: Application, currentActivity: Activity?, attachedModule: NativeModule) {
        synchronized(stateLock) {
            module = attachedModule
            if (!installed) {
                installed = true
                if (!initialConsumed && currentActivity != null) {
                    val intent = currentActivity.intent
                    if (intent != null && isLaunchTapCandidate(currentActivity, intent)) {
                        consumedIntents.add(intent)
                        initialTap = extractTap(intent)
                    }
                }
                app.registerActivityLifecycleCallbacks(lifecycleCallbacks)
            }
            if (currentActivity != null) {
                attachIntentListener(currentActivity)
            }
        }
        mainHandler.post { flushQueuedEvents() }
    }

    fun ensureFirebaseApp(context: Context): FirebaseApp {
        val appContext = context.applicationContext
        synchronized(appLock) {
            FirebaseApp.getApps(appContext).firstOrNull { it.name == FirebaseApp.DEFAULT_APP_NAME }?.let {
                return it
            }
            val rawJson = try {
                appContext.assets.open(ASSET_PATH).bufferedReader(Charsets.UTF_8).use { it.readText() }
            } catch (_: FileNotFoundException) {
                throw MissingGoogleServicesException(
                    "nacre: android-push: missing assets/google-services.json",
                )
            }
            val parsed = GoogleServicesConfig.parse(rawJson, appContext.packageName)
            val builder = FirebaseOptions.Builder()
                .setApplicationId(parsed.applicationId)
                .setApiKey(parsed.apiKey)
                .setProjectId(parsed.projectId)
                .setGcmSenderId(parsed.gcmSenderId)
            parsed.databaseUrl?.let { builder.setDatabaseUrl(it) }
            parsed.storageBucket?.let { builder.setStorageBucket(it) }
            return try {
                FirebaseApp.initializeApp(appContext, builder.build())
            } catch (_: IllegalStateException) {
                FirebaseApp.getInstance()
            }
        }
    }

    private fun messaging(context: Context): FirebaseMessaging {
        try {
            ensureFirebaseApp(context)
        } catch (err: MissingGoogleServicesException) {
            throw NativeModuleException("Error", err.message ?: "missing assets/google-services.json")
        } catch (err: InvalidGoogleServicesException) {
            throw NativeModuleException("Error", err.message ?: "invalid assets/google-services.json")
        }
        return FirebaseMessaging.getInstance()
    }

    fun getAutoInitEnabled(context: Context): Boolean = messaging(context).isAutoInitEnabled

    fun setAutoInitEnabled(context: Context, enabled: Any?) {
        if (enabled !is Boolean) {
            throw NativeModuleException("TypeError", "enabled must be a boolean")
        }
        messaging(context).isAutoInitEnabled = enabled
    }

    fun getToken(context: Context, promise: NativeModulePromise) {
        val fcm = try {
            messaging(context)
        } catch (err: Throwable) {
            promise.reject(err)
            return
        }
        fcm.token.addOnCompleteListener { task ->
            if (task.isSuccessful) {
                promise.resolve(task.result)
            } else {
                promise.reject(task.exception ?: RuntimeException("failed to get FCM token"))
            }
        }
    }

    fun deleteToken(context: Context, promise: NativeModulePromise) {
        val fcm = try {
            messaging(context)
        } catch (err: Throwable) {
            promise.reject(err)
            return
        }
        fcm.deleteToken().addOnCompleteListener { task ->
            if (task.isSuccessful) {
                promise.resolve(null)
            } else {
                promise.reject(task.exception ?: RuntimeException("failed to delete FCM token"))
            }
        }
    }

    fun subscribeToTopic(context: Context, topic: Any?, promise: NativeModulePromise) {
        val valid = validateTopic(topic, promise) ?: return
        val fcm = try {
            messaging(context)
        } catch (err: Throwable) {
            promise.reject(err)
            return
        }
        fcm.subscribeToTopic(valid).addOnCompleteListener { task ->
            if (task.isSuccessful) {
                promise.resolve(null)
            } else {
                promise.reject(task.exception ?: RuntimeException("failed to subscribe to topic \"$valid\""))
            }
        }
    }

    fun unsubscribeFromTopic(context: Context, topic: Any?, promise: NativeModulePromise) {
        val valid = validateTopic(topic, promise) ?: return
        val fcm = try {
            messaging(context)
        } catch (err: Throwable) {
            promise.reject(err)
            return
        }
        fcm.unsubscribeFromTopic(valid).addOnCompleteListener { task ->
            if (task.isSuccessful) {
                promise.resolve(null)
            } else {
                promise.reject(task.exception ?: RuntimeException("failed to unsubscribe from topic \"$valid\""))
            }
        }
    }

    private fun validateTopic(topic: Any?, promise: NativeModulePromise): String? {
        if (topic !is String) {
            promise.reject("TypeError", "topic must be a string")
            return null
        }
        if (!GoogleServicesConfig.isValidTopic(topic)) {
            promise.reject("RangeError", "topic must match [a-zA-Z0-9-_.~%]{1,900}")
            return null
        }
        return topic
    }

    fun consumeInitialNotification(): Map<String, Any?>? {
        synchronized(stateLock) {
            val tap = initialTap ?: return null
            initialTap = null
            initialConsumed = true
            return tap
        }
    }

    fun onNewToken(token: String) {
        dispatchOrQueue("token", token)
    }

    fun onMessage(message: RemoteMessage) {
        val notif = message.notification?.let { n ->
            linkedMapOf<String, Any?>(
                "title" to n.title,
                "body" to n.body,
                "channelId" to n.channelId,
                "tag" to n.tag,
                "icon" to n.icon,
                "sound" to n.sound,
                "color" to n.color,
                "clickAction" to n.clickAction,
                "imageUrl" to n.imageUrl?.toString(),
            )
        }
        @Suppress("DEPRECATION")
        val payload = linkedMapOf<String, Any?>(
            "messageId" to message.messageId,
            "from" to message.from,
            "to" to message.to,
            "collapseKey" to message.collapseKey,
            "messageType" to message.messageType,
            "sentTime" to message.sentTime,
            "ttl" to message.ttl,
            "priority" to priorityName(message.priority),
            "originalPriority" to priorityName(message.originalPriority),
            "data" to LinkedHashMap(message.data),
            "notification" to notif,
        )
        dispatchOrQueue("message", payload)
    }

    private fun priorityName(priority: Int): String = when (priority) {
        RemoteMessage.PRIORITY_HIGH -> "high"
        RemoteMessage.PRIORITY_NORMAL -> "normal"
        else -> "unknown"
    }

    private fun dispatchOrQueue(type: String, detail: Any?) {
        val target = module
        if (target != null && target.isRegistered) {
            target.emit(type, detail)
            return
        }
        synchronized(stateLock) {
            val currentTarget = module
            if (currentTarget != null && currentTarget.isRegistered) {
                currentTarget.emit(type, detail)
                return
            }
            if (queuedEvents.size >= MAX_QUEUED_EVENTS) queuedEvents.removeFirst()
            queuedEvents.addLast(type to detail)
        }
    }

    private fun flushQueuedEvents() {
        val target = module ?: return
        if (!target.isRegistered) return
        val items = synchronized(stateLock) {
            if (queuedEvents.isEmpty()) return
            queuedEvents.toList().also { queuedEvents.clear() }
        }
        for ((type, detail) in items) {
            target.emit(type, detail)
        }
    }

    private fun isLaunchTapCandidate(activity: Activity, intent: Intent): Boolean {
        if (intent in consumedIntents) return false
        if (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return false
        if (intent.flags and Intent.FLAG_ACTIVITY_CLEAR_TASK != 0 && activity.referrer?.host == SYSTEM_UI) {
            return false
        }
        return true
    }

    @Suppress("DEPRECATION")
    private fun extractTap(intent: Intent): Map<String, Any?>? {
        val extras: Bundle = intent.extras ?: return null
        val map = LinkedHashMap<String, Any?>()
        for (key in extras.keySet()) {
            map[key] = extras.get(key)
        }
        return GoogleServicesConfig.extractTapPayload(map)
    }

    private fun attachIntentListener(activity: Activity) {
        val component = activity as? ComponentActivity ?: return
        if (intentListeners.containsKey(component)) return
        val ref = WeakReference(component)
        val listener = Consumer<Intent> { intent ->
            if (ref.get() == null) return@Consumer
            if (intent in consumedIntents) return@Consumer
            consumedIntents.add(intent)
            val tap = extractTap(intent) ?: return@Consumer
            dispatchOrQueue("notificationopen", tap)
        }
        intentListeners[component] = listener
        component.addOnNewIntentListener(listener)
    }

    private val lifecycleCallbacks = object : Application.ActivityLifecycleCallbacks {
        override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {
            if (activity !is ComponentActivity) return
            attachIntentListener(activity)
            if (savedInstanceState != null) return
            val intent = activity.intent ?: return
            if (!isLaunchTapCandidate(activity, intent)) return
            consumedIntents.add(intent)
            val tap = extractTap(intent) ?: return
            synchronized(stateLock) {
                if (!initialConsumed && initialTap == null) {
                    initialTap = tap
                }
            }
        }

        override fun onActivityPostCreated(activity: Activity, savedInstanceState: Bundle?) {}
        override fun onActivityStarted(activity: Activity) {}
        override fun onActivityResumed(activity: Activity) {}
        override fun onActivityPaused(activity: Activity) {}
        override fun onActivityStopped(activity: Activity) {}
        override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}

        override fun onActivityDestroyed(activity: Activity) {
            val component = activity as? ComponentActivity ?: return
            val listener = synchronized(stateLock) { intentListeners.remove(component) } ?: return
            component.removeOnNewIntentListener(listener)
        }
    }
}
