// Location: application.locationManager (the system's LocationManager, not Google Play services,
// which open-source Android and many phones do not have). Only while the App is in use: no
// background location. The JS side is in builtin/parts/59-location.js, which also implements the
// Location value.
//
// - Positions cross the bridge as JSON. A Java Location's elapsedRealtimeNanos is on
//   SystemClock.elapsedRealtime (which counts deep sleep); here it is converted to the monotonic
//   clock System.nanoTime() reads (CLOCK_MONOTONIC, the clock performance.now() runs on) at the
//   moment the JSON is made, and JS subtracts the two clocks' zero points, measured once.
// - Updates go to one listener per provider, so asking again for a provider replaces its request
//   (Java's own rule for the same listener). Positions are dispatched on the manager as the internal
//   event @locationchange; JS turns them into Location values and dispatches locationchange.
// - Without the permission Java throws SecurityException: the synchronous calls return
//   {"@error": {...}} and JS throws it, getCurrentLocation resolves with the same shape.
// - locationenabledchange and providerschange are broadcasts, registered while JS listens.
//
// JS has already converted and checked the arguments; this side only validates.
package nacre.runtime

import android.app.Application
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.location.LocationRequest
import android.os.Build
import android.os.CancellationSignal
import android.os.SystemClock
import org.json.JSONArray
import org.json.JSONObject

internal class LocationDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Application::class.java to "Application",
        LocationManager::class.java to "LocationManager",
    )

    // LocationRequest.QUALITY_* (Android 12 and later; plain int constants)
    private val qualities = EnumTable(
        "highAccuracy" to 100,
        "balancedPowerAccuracy" to 102,
        "lowPower" to 104,
    )

    override val enums: Map<String, EnumTable<*>> = mapOf("locationQuality" to qualities)

    private val manager: LocationManager by lazy {
        host.app.getSystemService(LocationManager::class.java)
    }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Application && name == "locationManager") return manager
        return NOT_MINE
    }

    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? {
        if (className != "@location") return null
        return when (name) {
            "constants" -> {
                val o = JSONObject()
                    .put("GPS_PROVIDER", LocationManager.GPS_PROVIDER)
                    .put("NETWORK_PROVIDER", LocationManager.NETWORK_PROVIDER)
                    .put("PASSIVE_PROVIDER", LocationManager.PASSIVE_PROVIDER)
                if (Build.VERSION.SDK_INT >= 31) o.put("FUSED_PROVIDER", LocationManager.FUSED_PROVIDER)
                o.toString()
            }
            "monotonicNow" -> (System.nanoTime() / 1e6).toString()
            else -> null
        }
    }

    override fun read(target: Any, name: String): String? {
        if (target !is LocationManager || name != "isLocationEnabled") return null
        return target.isLocationEnabled.toString()
    }

    private fun provider(value: Any?, where: String): String {
        val name = value as? String ?: throw NacreTypeError("$where: expected a provider name")
        if (name !in manager.allProviders) throw NacreTypeError("$where: there is no provider named \"$name\"")
        return name
    }

    private fun long(value: Any?): Long? = (value as? Number)?.toLong()

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target !is LocationManager) return null
        return when (name) {
            // Not Java's getProviders(enabledOnly): without a location permission it leaves out the
            // providers the App may not use (an empty list with none granted, measured on Android
            // 17). Which providers exist and whether they are on are facts of their own; the
            // permission is checkSelfPermission's
            "getProviders" -> {
                val all = target.allProviders
                JSONArray(if (args.getOrNull(0) == true) all.filter { target.isProviderEnabled(it) } else all).toString()
            }
            "hasProvider" -> {
                if (Build.VERSION.SDK_INT < 31) return null
                val p = args.getOrNull(0) as? String ?: throw NacreTypeError("$name: expected a provider name")
                target.hasProvider(p).toString()
            }
            "isProviderEnabled" -> {
                val p = args.getOrNull(0) as? String ?: throw NacreTypeError("$name: expected a provider name")
                target.isProviderEnabled(p).toString()
            }
            "getLastKnownLocation" -> {
                val p = provider(args.getOrNull(0), name)
                guarded(name) { target.getLastKnownLocation(p)?.let { locationJson(it).toString() } ?: "null" }
            }
            // [provider, request]
            "requestLocationUpdates" -> {
                val p = provider(args.getOrNull(0), name)
                val request = args.getOrNull(1) as? Map<*, *> ?: throw NacreTypeError("$name: expected a request")
                guarded(name) {
                    requestUpdates(target, p, request)
                    "null"
                }
            }
            "removeUpdates" -> {
                val p = args.getOrNull(0) as? String ?: throw NacreTypeError("$name: expected a provider name")
                updates.remove(p)?.let { target.removeUpdates(it) }
                "null"
            }
            "cancelCurrentLocation" -> {
                val token = (args.getOrNull(0) as? Number)?.toInt() ?: throw NacreTypeError("$name: expected a token")
                currents.remove(token)?.cancel()
                "null"
            }
            else -> null
        }
    }

    // Without the permission Java throws SecurityException: NotAllowedError, as JSON for JS to throw
    private inline fun guarded(method: String, body: () -> String): String =
        try {
            body()
        } catch (e: SecurityException) {
            failure(method, e).toString()
        }

    private fun failure(method: String, e: Throwable): JSONObject {
        val error = JSONObject()
            .put("name", "NotAllowedError")
            .put("message", "$method: this App does not have the location permission it needs")
            .put("exception", e.javaClass.simpleName)
            .put("detail", e.message ?: "")
        return JSONObject().put("@error", error)
    }

    // ---- Positions ----

    // Java's elapsedRealtimeNanos -> milliseconds on the monotonic clock (see the top of the file)
    private fun monotonicMs(elapsedRealtimeNanos: Long): Double =
        (System.nanoTime() - (SystemClock.elapsedRealtimeNanos() - elapsedRealtimeNanos)) / 1e6

    private fun locationJson(l: Location): JSONObject {
        val o = JSONObject()
            .put("provider", l.provider ?: JSONObject.NULL)
            .put("latitude", l.latitude)
            .put("longitude", l.longitude)
            .put("time", l.time)
        if (l.elapsedRealtimeNanos != 0L) o.put("elapsedRealtime", monotonicMs(l.elapsedRealtimeNanos))
        if (l.hasAltitude()) o.put("altitude", l.altitude)
        if (l.hasAccuracy()) o.put("accuracy", l.accuracy.toDouble())
        if (l.hasVerticalAccuracy()) o.put("verticalAccuracy", l.verticalAccuracyMeters.toDouble())
        if (l.hasBearing()) o.put("bearing", l.bearing.toDouble())
        if (l.hasBearingAccuracy()) o.put("bearingAccuracy", l.bearingAccuracyDegrees.toDouble())
        if (l.hasSpeed()) o.put("speed", l.speed.toDouble())
        if (l.hasSpeedAccuracy()) o.put("speedAccuracy", l.speedAccuracyMetersPerSecond.toDouble())
        if (l.hasElapsedRealtimeUncertaintyNanos()) {
            o.put("elapsedRealtimeUncertainty", l.elapsedRealtimeUncertaintyNanos / 1e6)
        }
        if (Build.VERSION.SDK_INT >= 34) {
            if (l.hasMslAltitude()) o.put("mslAltitude", l.mslAltitudeMeters)
            if (l.hasMslAltitudeAccuracy()) o.put("mslAltitudeAccuracy", l.mslAltitudeAccuracyMeters.toDouble())
        }
        @Suppress("DEPRECATION")
        o.put("isMock", if (Build.VERSION.SDK_INT >= 31) l.isMock else l.isFromMockProvider)
        return o
    }

    // ---- getCurrentLocation ----

    private inner class Current(val callId: Int) {
        val signal = CancellationSignal()
        private var settled = false

        fun answer(json: String) {
            if (settled) return
            settled = true
            host.settle.json(callId, json)
        }

        // Cancelled by JS (the signal was aborted): JS has already rejected and ignores this; Java
        // calls nobody after a cancel, so the call is settled here
        fun cancel() {
            signal.cancel()
            answer("null")
        }
    }

    // Waiting getCurrentLocation calls, by the token JS gave
    private val currents = HashMap<Int, Current>()

    // An exception thrown from callAsync would leave the Promise pending forever: every failure
    // settles it instead
    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is LocationManager || name != "getCurrentLocation") return false
        try {
            // [provider, quality, duration, token]
            val p = provider(args.getOrNull(0), name)
            val token = (args.getOrNull(3) as? Number)?.toInt() ?: throw NacreTypeError("$name: expected a token")
            val request = if (Build.VERSION.SDK_INT >= 31) {
                val builder = LocationRequest.Builder(0)
                (args.getOrNull(1) as? String)?.let { builder.setQuality(qualities.forArgument("quality", it)) }
                long(args.getOrNull(2))?.let { builder.setDurationMillis(it) }
                builder.build()
            } else {
                null
            }
            val current = Current(callId)
            currents[token] = current
            val consumer = java.util.function.Consumer<Location?> { location ->
                currents.remove(token)
                current.answer(location?.let { locationJson(it).toString() } ?: "null")
            }
            try {
                if (Build.VERSION.SDK_INT >= 31) {
                    target.getCurrentLocation(p, request!!, current.signal, host.app.mainExecutor, consumer)
                } else {
                    target.getCurrentLocation(p, current.signal, host.app.mainExecutor, consumer)
                }
            } catch (e: SecurityException) {
                currents.remove(token)
                current.answer(failure(name, e).toString())
            }
        } catch (e: NacreTypeError) {
            host.settle.reject(callId, "TypeError", e.message ?: "")
        }
        return true
    }

    // ---- requestLocationUpdates ----

    private inner class Updates(private val provider: String) : LocationListener {
        override fun onLocationChanged(location: Location) {
            emit(listOf(location))
        }

        // Android 12 and later: a batch the system collected (maxUpdateDelay)
        override fun onLocationChanged(locations: MutableList<Location>) {
            emit(locations)
        }

        private fun emit(locations: List<Location>) {
            val list = JSONArray()
            for (l in locations) list.put(locationJson(l))
            val json = JSONObject().put("provider", provider).put("locations", list)
            host.emitter.json(manager, CHANGE_EVENT, json.toString(), CHANGE_CLASS)
        }
    }

    // The listener of each provider being received
    private val updates = HashMap<String, Updates>()

    private fun requestUpdates(target: LocationManager, provider: String, request: Map<*, *>) {
        val interval = long(request["interval"]) ?: throw NacreTypeError("requestLocationUpdates: interval is required")
        val distance = (request["minUpdateDistance"] as? Number)?.toFloat() ?: 0f
        val listener = updates[provider] ?: Updates(provider)
        if (Build.VERSION.SDK_INT >= 31) {
            val builder = LocationRequest.Builder(interval)
                .setMinUpdateDistanceMeters(distance)
                .setQuality(qualities.forArgument("quality", request["quality"] ?: "balancedPowerAccuracy"))
                .setMaxUpdateDelayMillis(long(request["maxUpdateDelay"]) ?: 0L)
            long(request["minUpdateInterval"])?.let { builder.setMinUpdateIntervalMillis(it) }
            (request["maxUpdates"] as? Number)?.let { builder.setMaxUpdates(it.toInt()) }
            long(request["duration"])?.let { builder.setDurationMillis(it) }
            target.requestLocationUpdates(provider, builder.build(), host.app.mainExecutor, listener)
        } else {
            target.requestLocationUpdates(provider, interval, distance, host.app.mainExecutor, listener)
        }
        updates[provider] = listener
    }

    // ---- The system's location setting ----

    private val receivers = HashMap<String, BroadcastReceiver>()

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (target !is LocationManager) return false
        val action = when (type) {
            "locationenabledchange" -> LocationManager.MODE_CHANGED_ACTION
            "providerschange" -> LocationManager.PROVIDERS_CHANGED_ACTION
            else -> return false
        }
        if (on) {
            if (receivers.containsKey(type)) return true
            val receiver = object : BroadcastReceiver() {
                override fun onReceive(context: Context, intent: Intent) {
                    host.emitter.plain(target, type)
                }
            }
            // System broadcasts still arrive at a receiver other apps cannot reach
            if (Build.VERSION.SDK_INT >= 33) {
                host.app.registerReceiver(receiver, IntentFilter(action), Context.RECEIVER_NOT_EXPORTED)
            } else {
                host.app.registerReceiver(receiver, IntentFilter(action))
            }
            receivers[type] = receiver
        } else {
            receivers.remove(type)?.let { host.app.unregisterReceiver(it) }
        }
        return true
    }

    override fun close() {
        for (listener in updates.values) manager.removeUpdates(listener)
        updates.clear()
        for (current in currents.values.toList()) current.cancel()
        currents.clear()
        for (receiver in receivers.values) host.app.unregisterReceiver(receiver)
        receivers.clear()
    }

    companion object {
        private const val CHANGE_EVENT = "@locationchange"
        private const val CHANGE_CLASS = "@LocationNotice"
    }
}
