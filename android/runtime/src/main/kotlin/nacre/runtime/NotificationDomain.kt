// Local notifications: application.notificationManager (NotificationManager), channels,
// posting and cancelling, and what the user does with a notification (tapping it, a button, swiping
// it away). The JS side is in builtin/parts/60-notifications.js, which implements the
// NotificationChannel and ANotification values.
//
// - Values cross the bridge as maps; Bitmaps travel among the objects, the map holding
//   {"@bitmap": index}. The notification's data is kept in its extras as JSON text.
// - Tapping: the notification opens the App's launch activity (singleTask) with an intent that
//   carries the notification's id, tag, action and data. On a cold start it is sent when the
//   activity is created, on the next turn, after activitycreate (the openurl path in AppDomain); while
//   the activity exists it comes through onNewIntent. Both are dispatched on that activity as the
//   internal event @notificationclick, and JS forwards them to application as notificationclick with
//   the activity. Activities the system recreates (restored, from Recents, relaunched after an
//   update) do not count, as for openurl.
// - Swiping away: the notification's delete intent is a broadcast to a receiver registered while JS
//   listens for notificationclose, so it only arrives while the App's process is alive; cancel() and
//   auto-cancel on tap do not send it (Android does not).
// - The App's and a channel's block state are system broadcasts, registered while JS listens.
//
// JS has already converted and checked the values; this side only validates.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Bitmap
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.core.util.Consumer
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener

internal class NotificationDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Application::class.java to "Application",
        NotificationManager::class.java to "NotificationManager",
    )

    private val importances = EnumTable(
        "none" to NotificationManager.IMPORTANCE_NONE,
        "min" to NotificationManager.IMPORTANCE_MIN,
        "low" to NotificationManager.IMPORTANCE_LOW,
        "default" to NotificationManager.IMPORTANCE_DEFAULT,
        "high" to NotificationManager.IMPORTANCE_HIGH,
    )

    private val visibilities = EnumTable(
        "secret" to Notification.VISIBILITY_SECRET,
        "private" to Notification.VISIBILITY_PRIVATE,
        "public" to Notification.VISIBILITY_PUBLIC,
    )

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "notificationImportance" to importances,
        "notificationVisibility" to visibilities,
    )

    private val manager: NotificationManager by lazy {
        host.app.getSystemService(NotificationManager::class.java)
    }

    private val closeAction = host.app.packageName + ".nacre.NOTIFICATION_CLOSE"

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Application && name == "notificationManager") return manager
        return NOT_MINE
    }

    // ---- Reading ----

    override fun read(target: Any, name: String): String? {
        if (target !is NotificationManager) return null
        return when (name) {
            "areNotificationsEnabled" -> target.areNotificationsEnabled().toString()
            "notificationChannels" -> JSONArray(target.notificationChannels.map(::channelJson)).toString()
            "activeNotifications" -> {
                val list = JSONArray()
                for (n in target.activeNotifications) {
                    list.put(
                        JSONObject()
                            .put("id", n.id)
                            .put("tag", n.tag ?: JSONObject.NULL)
                            .put("channelId", n.notification.channelId ?: JSONObject.NULL)
                            .put("postTime", n.postTime)
                            .put("data", dataValue(n.notification.extras.getString(DATA))),
                    )
                }
                list.toString()
            }
            else -> null
        }
    }

    private fun dataValue(json: String?): Any = json?.let { JSONTokener(it).nextValue() } ?: JSONObject.NULL

    private fun channelJson(c: NotificationChannel): JSONObject {
        val vibration: Any = if (!c.shouldVibrate()) JSONObject.NULL else JSONArray(c.vibrationPattern?.toList() ?: emptyList<Long>())
        return JSONObject()
            .put("id", c.id)
            .put("name", c.name.toString())
            // IMPORTANCE_MAX is unused by the system; read anything above high as high
            .put("importance", importances.name(c.importance) ?: "high")
            .put("description", c.description ?: JSONObject.NULL)
            .put("showBadge", c.canShowBadge())
            // Unsigned ARGB; JS turns it into a color string
            .put("lightColor", if (c.shouldShowLights()) c.lightColor.toLong() and 0xFFFFFFFFL else JSONObject.NULL)
            .put("vibrationPattern", vibration)
            .put("lockscreenVisibility", visibilities.name(c.lockscreenVisibility) ?: JSONObject.NULL)
            .put("bypassDnd", c.canBypassDnd())
            .put("sound", c.sound?.toString() ?: JSONObject.NULL)
    }

    // ---- Calls ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target !is NotificationManager) return null
        return when (name) {
            "createNotificationChannel" -> {
                val map = args.getOrNull(0) as? Map<*, *> ?: throw NacreTypeError("$name: expected a channel")
                target.createNotificationChannel(channel(map))
                "null"
            }
            "getNotificationChannel" -> {
                val id = args.getOrNull(0) as? String ?: throw NacreTypeError("$name: expected a channel id")
                target.getNotificationChannel(id)?.let { channelJson(it).toString() } ?: "null"
            }
            "deleteNotificationChannel" -> {
                val id = args.getOrNull(0) as? String ?: throw NacreTypeError("$name: expected a channel id")
                target.deleteNotificationChannel(id)
                "null"
            }
            // [id, tag, notification], objects from index 3: the Bitmaps
            "notify" -> {
                val id = (args.getOrNull(0) as? Number)?.toInt() ?: throw NacreTypeError("$name: expected an id")
                val tag = args.getOrNull(1) as? String
                val map = args.getOrNull(2) as? Map<*, *> ?: throw NacreTypeError("$name: expected a notification")
                val channelId = map["channelId"] as? String ?: throw NacreTypeError("$name: expected a channel id")
                // Java does not throw here, it drops the notification and logs: no exception for a cause
                if (target.getNotificationChannel(channelId) == null) {
                    val error = JSONObject()
                        .put("name", "NotFoundError")
                        .put("message", "notify: there is no channel with id \"$channelId\"; create it first")
                        .put("exception", JSONObject.NULL)
                        .put("detail", "")
                    return JSONObject().put("@error", error).toString()
                }
                val builder = builder(map, objects)
                val data = map["data"] as? String
                builder.setContentIntent(launchIntent(id, tag, "", data))
                builder.setDeleteIntent(closeIntent(id, tag, data))
                actions(map["actions"], id, tag, data).forEach(builder::addAction)
                target.notify(tag, id, builder.build())
                "null"
            }
            "cancel" -> {
                val id = (args.getOrNull(0) as? Number)?.toInt() ?: throw NacreTypeError("$name: expected an id")
                target.cancel(args.getOrNull(1) as? String, id)
                "null"
            }
            "cancelAll" -> {
                target.cancelAll()
                "null"
            }
            else -> null
        }
    }

    private fun channel(map: Map<*, *>): NotificationChannel {
        val id = map["id"] as? String ?: throw NacreTypeError("createNotificationChannel: expected an id")
        val name = map["name"] as? String ?: throw NacreTypeError("createNotificationChannel: expected a name")
        val c = NotificationChannel(id, name, importances.forArgument("importance", map["importance"]))
        c.description = map["description"] as? String
        c.setShowBadge(map["showBadge"] != false)
        val light = map["lightColor"] as? Number
        c.enableLights(light != null)
        if (light != null) c.lightColor = light.toLong().toInt()
        // null: no vibration; empty: the system's default pattern
        val pattern = map["vibrationPattern"] as? List<*>
        c.enableVibration(pattern != null)
        if (pattern != null && pattern.isNotEmpty()) c.vibrationPattern = pattern.map { (it as Number).toLong() }.toLongArray()
        val sound = map["sound"] as? String
        if (sound == null) {
            c.setSound(null, null)
        } else if (sound != Settings.System.DEFAULT_NOTIFICATION_URI.toString()) {
            c.setSound(Uri.parse(sound), Notification.AUDIO_ATTRIBUTES_DEFAULT)
        }
        return c
    }

    private fun bitmap(value: Any?, objects: List<Any?>): Bitmap? {
        val index = ((value as? Map<*, *>)?.get("@bitmap") as? Number)?.toInt() ?: return null
        return objects.getOrNull(index) as? Bitmap ?: throw NacreTypeError("notify: expected a Bitmap")
    }

    private fun text(map: Map<*, *>, key: String): String? = map[key] as? String

    private fun builder(map: Map<*, *>, objects: List<Any?>): Notification.Builder {
        val channelId = map["channelId"] as? String ?: throw NacreTypeError("notify: expected a channel id")
        val b = Notification.Builder(host.app, channelId)
        text(map, "contentTitle")?.let { b.setContentTitle(it) }
        text(map, "contentText")?.let { b.setContentText(it) }
        text(map, "subText")?.let { b.setSubText(it) }
        val small = bitmap(map["smallIcon"], objects)
        if (small != null) b.setSmallIcon(Icon.createWithBitmap(small)) else b.setSmallIcon(appIcon())
        bitmap(map["largeIcon"], objects)?.let { b.setLargeIcon(it) }
        b.setAutoCancel(map["autoCancel"] == true)
        b.setOngoing(map["ongoing"] == true)
        b.setOnlyAlertOnce(map["onlyAlertOnce"] == true)
        (map["when"] as? Number)?.let { b.setWhen(it.toLong()) }
        // Always set: the platform's default depends on the target SDK
        b.setShowWhen(map["showWhen"] == true)
        text(map, "category")?.let { b.setCategory(it) }
        (map["color"] as? Number)?.let { b.setColor(it.toLong().toInt()) }
        (map["number"] as? Number)?.let { b.setNumber(it.toInt()) }
        b.setVisibility(visibilities.forArgument("visibility", map["visibility"] ?: "private"))
        (map["publicVersion"] as? Map<*, *>)?.let { b.setPublicVersion(builder(it, objects).build()) }
        (map["timeoutAfter"] as? Number)?.let { b.setTimeoutAfter(it.toLong()) }
        (map["progress"] as? Map<*, *>)?.let { p ->
            b.setProgress((p["max"] as Number).toInt(), (p["progress"] as Number).toInt(), p["indeterminate"] == true)
        }
        (map["style"] as? Map<*, *>)?.let { b.setStyle(style(it, objects)) }
        text(map, "data")?.let { b.addExtras(Bundle().apply { putString(DATA, it) }) }
        return b
    }

    private fun style(map: Map<*, *>, objects: List<Any?>): Notification.Style = when (map["type"]) {
        "bigText" -> Notification.BigTextStyle().apply {
            bigText(text(map, "bigText"))
            text(map, "bigContentTitle")?.let { setBigContentTitle(it) }
            text(map, "summaryText")?.let { setSummaryText(it) }
        }
        "bigPicture" -> Notification.BigPictureStyle().apply {
            bigPicture(bitmap(map["bigPicture"], objects))
            text(map, "bigContentTitle")?.let { setBigContentTitle(it) }
            text(map, "summaryText")?.let { setSummaryText(it) }
        }
        "inbox" -> Notification.InboxStyle().apply {
            for (line in map["lines"] as? List<*> ?: emptyList<Any>()) addLine(line as? String)
            text(map, "bigContentTitle")?.let { setBigContentTitle(it) }
            text(map, "summaryText")?.let { setSummaryText(it) }
        }
        else -> throw NacreTypeError("notify: unknown style")
    }

    private fun actions(value: Any?, id: Int, tag: String?, data: String?): List<Notification.Action> {
        val list = value as? List<*> ?: return emptyList()
        return list.map { item ->
            val a = item as? Map<*, *> ?: throw NacreTypeError("notify: expected an action")
            val actionId = a["id"] as? String ?: throw NacreTypeError("notify: expected an action id")
            val title = a["title"] as? String ?: ""
            Notification.Action.Builder(null as Icon?, title, launchIntent(id, tag, actionId, data)).build()
        }
    }

    // The App's own icon, the default small icon (the system only uses its alpha)
    private fun appIcon(): Icon {
        val res = host.app.applicationInfo.icon
        return Icon.createWithResource(host.app, if (res != 0) res else android.R.drawable.sym_def_app_icon)
    }

    // ---- Tapping ----

    // Each (tag, id, action) gets its own PendingIntent: the identifier takes part in Intent
    // equality, extras do not
    private fun launchIntent(id: Int, tag: String?, action: String, data: String?): PendingIntent {
        val intent = host.app.packageManager.getLaunchIntentForPackage(host.app.packageName)
            ?: Intent().setPackage(host.app.packageName)
        intent.identifier = "nacre.notification.click/${tag ?: ""}/$id/$action"
        intent.putExtra(EXTRA_ID, id).putExtra(EXTRA_TAG, tag).putExtra(EXTRA_ACTION, action).putExtra(EXTRA_DATA, data)
        return PendingIntent.getActivity(host.app, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

    private fun closeIntent(id: Int, tag: String?, data: String?): PendingIntent {
        val intent = Intent(closeAction).setPackage(host.app.packageName)
        intent.identifier = "nacre.notification.close/${tag ?: ""}/$id"
        intent.putExtra(EXTRA_ID, id).putExtra(EXTRA_TAG, tag).putExtra(EXTRA_DATA, data)
        return PendingIntent.getBroadcast(host.app, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

    private fun noticeJson(intent: Intent): JSONObject? {
        if (!intent.hasExtra(EXTRA_ID)) return null
        return JSONObject()
            .put("id", intent.getIntExtra(EXTRA_ID, 0))
            .put("tag", intent.getStringExtra(EXTRA_TAG) ?: JSONObject.NULL)
            .put("action", intent.getStringExtra(EXTRA_ACTION) ?: "")
            .put("data", dataValue(intent.getStringExtra(EXTRA_DATA)))
    }

    private fun emitClick(activity: Activity, intent: Intent) {
        val json = noticeJson(intent) ?: return
        host.emitter.json(activity, CLICK_EVENT, json.toString(), CLICK_CLASS)
    }

    private val newIntentListeners = HashMap<Activity, Consumer<Intent>>()

    private val activityCallbacks = object : Application.ActivityLifecycleCallbacks {
        override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {
            if (activity !is NacreActivity) return
            val listener = Consumer<Intent> { intent -> emitClick(activity, intent) }
            activity.addOnNewIntentListener(listener)
            newIntentListeners[activity] = listener
        }

        override fun onActivityPostCreated(activity: Activity, savedInstanceState: Bundle?) {
            if (activity !is NacreActivity || savedInstanceState != null) return
            val intent = activity.intent ?: return
            if (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return
            // Relaunched by the system UI after an update (see AppDomain)
            if (intent.flags and Intent.FLAG_ACTIVITY_CLEAR_TASK != 0 && activity.referrer?.host == SYSTEM_UI) return
            emitClick(activity, intent)
        }

        override fun onActivityStarted(activity: Activity) {}
        override fun onActivityResumed(activity: Activity) {}
        override fun onActivityPaused(activity: Activity) {}
        override fun onActivityStopped(activity: Activity) {}
        override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
        override fun onActivityDestroyed(activity: Activity) {
            val listener = newIntentListeners.remove(activity) ?: return
            (activity as? NacreActivity)?.removeOnNewIntentListener(listener)
        }
    }

    init {
        host.app.registerActivityLifecycleCallbacks(activityCallbacks)
    }

    // ---- Broadcasts: swiping away, block states ----

    private val receivers = HashMap<String, BroadcastReceiver>()

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val action = when {
            target is Application && type == "notificationclose" -> closeAction
            target is NotificationManager && type == "notificationsenabledchange" -> NotificationManager.ACTION_APP_BLOCK_STATE_CHANGED
            target is NotificationManager && type == "channelblockchange" -> NotificationManager.ACTION_NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED
            else -> return false
        }
        if (!on) {
            receivers.remove(type)?.let { host.app.unregisterReceiver(it) }
            return true
        }
        if (receivers.containsKey(type)) return true
        val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) {
                when (type) {
                    "notificationclose" -> noticeJson(intent)?.let {
                        host.emitter.json(target, type, it.toString(), "NotificationEvent")
                    }
                    "notificationsenabledchange" -> host.emitter.plain(target, type)
                    else -> {
                        val json = JSONObject()
                            .put("channelId", intent.getStringExtra(NotificationManager.EXTRA_NOTIFICATION_CHANNEL_ID) ?: "")
                            .put("isBlocked", intent.getBooleanExtra(NotificationManager.EXTRA_BLOCKED_STATE, false))
                        host.emitter.json(target, type, json.toString(), "ChannelBlockChangeEvent")
                    }
                }
            }
        }
        // Not reachable by other apps: the delete intent is this App's own, the rest the system's
        if (Build.VERSION.SDK_INT >= 33) {
            host.app.registerReceiver(receiver, IntentFilter(action), Context.RECEIVER_NOT_EXPORTED)
        } else {
            host.app.registerReceiver(receiver, IntentFilter(action))
        }
        receivers[type] = receiver
        return true
    }

    override fun close() {
        host.app.unregisterActivityLifecycleCallbacks(activityCallbacks)
        for ((activity, listener) in newIntentListeners) (activity as? NacreActivity)?.removeOnNewIntentListener(listener)
        newIntentListeners.clear()
        for (receiver in receivers.values) host.app.unregisterReceiver(receiver)
        receivers.clear()
    }

    companion object {
        private const val DATA = "nacre.notification.data"
        private const val EXTRA_ID = "nacre.notification.id"
        private const val EXTRA_TAG = "nacre.notification.tag"
        private const val EXTRA_ACTION = "nacre.notification.action"
        private const val EXTRA_DATA = "nacre.notification.data"
        private const val CLICK_EVENT = "@notificationclick"
        private const val CLICK_CLASS = "@NotificationNotice"
        private const val SYSTEM_UI = "com.android.systemui"
    }
}
