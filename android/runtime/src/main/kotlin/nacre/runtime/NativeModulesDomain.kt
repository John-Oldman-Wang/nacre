// Native modules on the runtime's side: application.nativeModules, class NativeModules. The public
// interface a module is written against is NativeModule.kt; the JS side is
// builtin/parts/45-native-modules.js.
//
// Registration: the first time JS reads application.nativeModules (callObject handing out the hub),
// not when the runtime starts, so JS decides when third-party code first runs (after the user has
// agreed to the privacy policy, say). The app's merged manifest is read for <meta-data> whose value
// is nacre.module.provider; each name is a NativeModuleProvider class, in name order: a Kotlin
// object's INSTANCE, or else one created through its constructor without arguments. A provider
// whose class can't be loaded, that can't be created, or that throws is skipped with a warning;
// anything it throws is caught, Errors included (a missing native library or class is an Error,
// not an Exception). A module whose name is taken is not registered (the first stays).
//
// For the bridge, all modules share one native object (NativeModuleHub, the one
// application.nativeModules wraps), with the module and method names as arguments:
//
//   names                              the registered names, sorted
//   describe(name)                     { sync, async, events } or null
//   call(module, method, tree, bytes)  a sync call; returns the envelope below
//   callAsync(...)                     an async call; settles with the envelope (or bytes)
//   listen(module, type, on)           JS started or stopped listening to an event
//
// Binary data crosses as base64: arguments arrive as a tree with null at each binary position plus
// a table [position, base64]; results go back the same way. The envelope:
//   { ok: true,  value: tree, bytes?: [[position, base64], …] }
//   { ok: false, error: { name, message, code? } }
// Events go out on application as @nativemodule, a CustomEvent whose detail is
// { module, type, detail, bytes? }; the JS side forwards it to the module object.
//
// The same as iOS (NacreModules.mm) except where Kotlin differs: what isn't plain data is named by
// its Java class, an exception's name is its simple class name, and a promise dropped without being
// settled is rejected once the garbage collector finds it (a phantom reference), not at a known
// moment.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.util.Base64
import android.util.Log
import org.json.JSONObject
import java.lang.reflect.InvocationTargetException
import java.lang.reflect.Modifier
import java.lang.ref.PhantomReference
import java.lang.ref.ReferenceQueue
import java.lang.ref.WeakReference
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicBoolean

internal fun nativeModuleWarning(text: String, error: Throwable? = null) {
    Log.w("Nacre", "native module warning: $text", error)
}

// The single object application.nativeModules wraps
internal class NativeModuleHub

internal class NativeModulesDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        NativeModuleHub::class.java to "NativeModules",
        // application.nativeModules is taken from the App itself, so the App's members ask here too
        Application::class.java to "Application",
    )

    private val hub = NativeModuleHub()

    // Filled once, the first time JS reads application.nativeModules (on the main thread); read on
    // the main thread afterwards
    private val modules = LinkedHashMap<String, NativeModule>()
    private var loaded = false

    // ---- The activity in front ----
    //
    // The NacreActivity last resumed and not yet destroyed. Kept while another activity (a
    // third-party SDK's, the system's permission dialog) is in front of it: that is the one a module
    // starts things from. While there is none, the one being created: activitycreate is dispatched
    // before the activity is resumed (the first time, before any has been), and the UI is built
    // there, so a module called from it needs that activity. onActivityCreated comes before
    // onActivityPostCreated, where activitycreate is dispatched
    private var current: WeakReference<Activity>? = null

    private val activityCallbacks = object : Application.ActivityLifecycleCallbacks {
        override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {
            if (activity is NacreActivity && current?.get() == null) current = WeakReference(activity)
        }
        override fun onActivityResumed(activity: Activity) {
            if (activity is NacreActivity) current = WeakReference(activity)
        }
        override fun onActivityDestroyed(activity: Activity) {
            if (current?.get() === activity) current = null
        }
        override fun onActivityStarted(activity: Activity) {}
        override fun onActivityPaused(activity: Activity) {}
        override fun onActivityStopped(activity: Activity) {}
        override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
    }

    private val context = NativeModuleContext(host.app) { current?.get() }

    // ---- Promises dropped without being settled ----
    //
    // Each pending call keeps a phantom reference to its NativeModulePromise; when the collector
    // finds the promise unreachable the reference is enqueued, and if the call hasn't been settled
    // by then it is rejected here. The references are held in pending until then
    private val dropped = ReferenceQueue<NativeModulePromise>()
    private val pending: MutableSet<PromiseReference> = ConcurrentHashMap.newKeySet()

    private class PromiseReference(promise: NativeModulePromise, queue: ReferenceQueue<NativeModulePromise>) :
        PhantomReference<NativeModulePromise>(promise, queue) {
        // Set right after construction; the reference must not hold the promise itself
        lateinit var settlement: Settlement
    }

    private val watcher = Thread({
        try {
            while (true) {
                val reference = dropped.remove() as PromiseReference
                pending.remove(reference)
                reference.settlement.dropped()
            }
        } catch (_: InterruptedException) {
            // The runtime closed
        }
    }, "Nacre native module promises").apply {
        isDaemon = true
        start()
    }

    // The activity callbacks are subscribed right away: which activity is current must be known
    // whenever JS first reads application.nativeModules
    init {
        host.app.registerActivityLifecycleCallbacks(activityCallbacks)
    }

    override fun close() {
        host.app.unregisterActivityLifecycleCallbacks(activityCallbacks)
        watcher.interrupt()
    }

    private fun loadProviders() {
        val app = host.app
        val info = try {
            if (Build.VERSION.SDK_INT >= 33) {
                app.packageManager.getApplicationInfo(
                    app.packageName, PackageManager.ApplicationInfoFlags.of(PackageManager.GET_META_DATA.toLong()))
            } else {
                @Suppress("DEPRECATION")
                app.packageManager.getApplicationInfo(app.packageName, PackageManager.GET_META_DATA)
            }
        } catch (e: PackageManager.NameNotFoundException) {
            nativeModuleWarning("could not read the app's manifest; no native modules", e)
            return
        }
        val meta = info.metaData ?: return
        // Sorted: the order is the same on every launch, so which of two modules with the same name
        // wins doesn't change
        for (key in meta.keySet().sorted()) {
            // Bundle.getString would log a warning for every <meta-data> of the app that isn't a
            // string
            @Suppress("DEPRECATION")
            if (meta.get(key) != PROVIDER_VALUE) continue
            val cls = try {
                Class.forName(key, true, app.classLoader)
            } catch (e: Throwable) {
                // Not there, or its static initializer failed
                nativeModuleWarning("could not load the native module provider class $key; skipped", e)
                continue
            }
            if (!NativeModuleProvider::class.java.isAssignableFrom(cls)) {
                nativeModuleWarning("$key is named as a native module provider but does not implement " +
                                    "nacre.runtime.NativeModuleProvider; skipped")
                continue
            }
            val provider = try {
                providerInstance(cls)
            } catch (e: InvocationTargetException) {
                nativeModuleWarning("the constructor of the native module provider $key threw; skipped", e.cause ?: e)
                continue
            } catch (e: Throwable) {
                nativeModuleWarning("could not create the native module provider $key (it needs to be a Kotlin " +
                                    "object or have a public constructor without arguments); skipped", e)
                continue
            }
            val given = try {
                provider.nativeModules(context)
            } catch (e: Throwable) {
                nativeModuleWarning("$key.nativeModules threw; its modules were not registered", e)
                continue
            }
            for (module in given) register(module)
        }
    }

    // A Kotlin object: its INSTANCE. Otherwise a new one through the constructor without arguments
    private fun providerInstance(cls: Class<*>): NativeModuleProvider {
        val single = try {
            cls.getField("INSTANCE").takeIf { Modifier.isStatic(it.modifiers) }?.get(null)
        } catch (_: NoSuchFieldException) {
            null
        }
        if (single is NativeModuleProvider) return single
        return cls.getDeclaredConstructor().newInstance() as NativeModuleProvider
    }

    private fun register(module: NativeModule) {
        if (module.isRegistered) {
            nativeModuleWarning("native module \"${module.name}\" was handed in twice; the second time was ignored")
            return
        }
        if (module.name in modules) {
            nativeModuleWarning("a module named \"${module.name}\" is already registered; the second one was not registered")
            return
        }
        modules[module.name] = module
        module.registry = this
    }

    // ---- The bridge ----

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Application && name == "nativeModules") {
            if (!loaded) {
                loaded = true
                loadProviders()
            }
            return hub
        }
        return NOT_MINE
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target !is NativeModuleHub) return null
        return when (name) {
            "names" -> quoteList(modules.keys.sorted())
            "describe" -> modules[args.getOrNull(0) as? String]?.let(::describe) ?: "null"
            "call" -> invokeSync(args)
            "listen" -> {
                val module = modules[args.getOrNull(0) as? String]
                val type = args.getOrNull(1) as? String
                if (module != null && type != null && type in module.events) {
                    if (args.getOrNull(2) == true) module.listened.add(type) else module.listened.remove(type)
                }
                "null"
            }
            else -> null
        }
    }

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is NativeModuleHub || name != "callAsync") return false
        val moduleName = args.getOrNull(0) as? String ?: ""
        val methodName = args.getOrNull(1) as? String ?: ""
        val settlement = Settlement(callId, label(moduleName, methodName))
        val entry = findMethod(moduleName, methodName, wantAsync = true) { settlement.fail(it) } ?: return true
        val promise = NativeModulePromise(settlement)
        val reference = PromiseReference(promise, dropped)
        reference.settlement = settlement
        settlement.reference = reference
        pending.add(reference)
        try {
            (entry.handler as NativeModule.AsyncMethod).invoke(incoming(args.getOrNull(2), args.getOrNull(3)), promise)
        } catch (e: Throwable) {
            if (e !is NativeModuleException) nativeModuleWarning("${settlement.label} threw", e)
            settlement.fail(failure(e))
        }
        return true
    }

    private fun describe(module: NativeModule): String {
        val sync = module.methods.filterValues { !it.isAsync }.keys.sorted()
        val async = module.methods.filterValues { it.isAsync }.keys.sorted()
        return "{\"sync\":${quoteList(sync)},\"async\":${quoteList(async)},\"events\":${quoteList(module.events.sorted())}}"
    }

    // Find the method to call. If it is not found, or sync and async are mixed up, report through
    // fail and return null. The JS side already checks before crossing the bridge, so these are
    // normally unreachable; they stay because the JS side's table is a copy taken at get()
    private inline fun findMethod(moduleName: String, methodName: String, wantAsync: Boolean,
                                  fail: (String) -> Unit): NativeModule.Entry? {
        val module = modules[moduleName]
        if (module == null) {
            fail(failure("TypeError", "no native module named \"$moduleName\""))
            return null
        }
        val entry = module.methods[methodName]
        if (entry == null) {
            fail(failure("TypeError", "native module \"$moduleName\" has no method \"$methodName\""))
            return null
        }
        if (entry.isAsync != wantAsync) {
            val (kind, use) = if (entry.isAsync) "an async" to "callAsync()" else "a sync" to "call()"
            fail(failure("TypeError", "\"$methodName\" is $kind method of native module \"$moduleName\"; use $use instead"))
            return null
        }
        return entry
    }

    private fun invokeSync(args: List<*>): String {
        val moduleName = args.getOrNull(0) as? String ?: ""
        val methodName = args.getOrNull(1) as? String ?: ""
        var failed: String? = null
        val entry = findMethod(moduleName, methodName, wantAsync = false) { failed = it } ?: return failed!!
        val label = label(moduleName, methodName)
        val result = try {
            (entry.handler as NativeModule.Method).invoke(incoming(args.getOrNull(2), args.getOrNull(3)))
        } catch (e: Throwable) {
            if (e !is NativeModuleException) nativeModuleWarning("$label threw", e)
            return failure(e)
        }
        return success(result, label)
    }

    // ---- Events ----

    fun emit(module: NativeModule, type: String, detail: Any?) {
        if (type !in module.events) {
            nativeModuleWarning("native module \"${module.name}\" emitted \"$type\", which it did not declare " +
                                "with addEvent; dropped")
            return
        }
        if (type !in module.listened) return
        val bytes = StringBuilder()
        val tree = try {
            outgoing(detail, ArrayList(), bytes)
        } catch (e: NotPlainData) {
            nativeModuleWarning("native module \"${module.name}\" emitted \"$type\" with a detail that cannot be " +
                                "passed to JavaScript (${e.message}); dropped")
            return
        }
        val inner = StringBuilder("{\"module\":").append(JSONObject.quote(module.name))
            .append(",\"type\":").append(JSONObject.quote(type))
            .append(",\"detail\":").append(tree)
        if (bytes.isNotEmpty()) inner.append(",\"bytes\":[").append(bytes).append(']')
        inner.append('}')
        // Sent on application: the JS side listens there once and forwards it to the module object
        host.emitter.json(host.app, EVENT, "{\"detail\":$inner}", "CustomEvent")
    }

    // ---- Settling an async call ----
    //
    // Only the first of resolve and reject counts (later ones are ignored with a warning). Settle
    // can be called on any thread and moves to the main thread itself
    inner class Settlement(private val callId: Int, val label: String) {
        private val settled = AtomicBoolean(false)
        @Volatile
        var reference: PhantomReference<NativeModulePromise>? = null

        private fun claim(what: String): Boolean {
            if (settled.compareAndSet(false, true)) {
                release()
                return true
            }
            nativeModuleWarning("$label: $what was called after the call had already been settled; ignored")
            return false
        }

        private fun release() {
            reference?.let { pending.remove(it); it.clear() }
            reference = null
        }

        fun resolve(value: Any?) {
            if (!claim("resolve")) return
            // A block of binary data handed back directly takes the bridge's byte path, without
            // base64. Copied: the module may keep the array, and the ArrayBuffer JS gets is
            // writable. Empty data takes the envelope (zero-length memory has nothing to hand over)
            if (value is ByteArray && value.isNotEmpty()) {
                host.settle.bytes(callId, value.copyOf())
                return
            }
            host.settle.json(callId, success(value, label))
        }

        fun reject(error: Throwable) {
            if (!claim("reject")) return
            host.settle.json(callId, failure(error))
        }

        // The runtime's own failures: not found, the handler threw. Ignored if already settled
        fun fail(envelope: String) {
            if (!settled.compareAndSet(false, true)) return
            release()
            host.settle.json(callId, envelope)
        }

        fun dropped() {
            if (!settled.compareAndSet(false, true)) return
            nativeModuleWarning("$label dropped its promise without calling resolve or reject; the promise was rejected")
            host.settle.json(callId, failure("Error", "$label finished without calling resolve or reject"))
        }
    }

    // ---- Values ----

    private class NotPlainData(message: String) : Exception(message)

    // Turn a Kotlin value into JSON text. ByteArray positions hold null, and an entry
    // [position, base64] is appended to bytes. If something cannot cross the bridge, throw
    // NotPlainData saying what is at which position. Nothing is replaced or dropped: values that
    // silently become null are the hardest to track down
    private fun outgoing(given: Any?, path: ArrayList<Any>, bytes: StringBuilder): String {
        if (path.size > MAX_DEPTH) throw NotPlainData("nested more than $MAX_DEPTH levels deep (does a container contain itself?)")
        return when (given) {
            null, Unit -> "null"
            is Boolean -> given.toString()
            is String -> {
                if (hasLoneSurrogate(given)) throw NotPlainData("a string with an unpaired surrogate at ${describePath(path)}")
                JSONObject.quote(given)
            }
            is Double, is Float, is Int, is Long -> {
                val number = (given as Number).toDouble()
                if (!number.isFinite()) throw NotPlainData("a number that is not finite at ${describePath(path)}")
                // Double.toString round-trips and is valid JSON (1.0, -0.0, 1.0E21, 4.9E-324)
                number.toString()
            }
            is ByteArray -> {
                if (bytes.isNotEmpty()) bytes.append(',')
                bytes.append('[').append(pathJson(path)).append(',')
                    .append(JSONObject.quote(Base64.encodeToString(given, Base64.NO_WRAP))).append(']')
                "null"
            }
            is List<*> -> {
                val out = StringBuilder("[")
                given.forEachIndexed { i, item ->
                    if (i > 0) out.append(',')
                    path.add(i)
                    out.append(outgoing(item, path, bytes))
                    path.removeAt(path.size - 1)
                }
                out.append(']').toString()
            }
            is Map<*, *> -> {
                val out = StringBuilder("{")
                var first = true
                for ((key, item) in given) {
                    if (key !is String) {
                        throw NotPlainData("a map key that is not a string (${key?.javaClass?.name ?: "null"}) " +
                                           "at ${describePath(path)}")
                    }
                    if (hasLoneSurrogate(key)) throw NotPlainData("a map key with an unpaired surrogate at ${describePath(path)}")
                    if (!first) out.append(',')
                    first = false
                    path.add(key)
                    out.append(JSONObject.quote(key)).append(':').append(outgoing(item, path, bytes))
                    path.removeAt(path.size - 1)
                }
                out.append('}').toString()
            }
            else -> throw NotPlainData("${given.javaClass.name} at ${describePath(path)}")
        }
    }

    private fun success(result: Any?, label: String): String {
        val bytes = StringBuilder()
        val tree = try {
            outgoing(result, ArrayList(), bytes)
        } catch (e: NotPlainData) {
            return failure("TypeError", "$label returned a value that cannot be passed to JavaScript: ${e.message}. " +
                                        "Only null, booleans, numbers, strings, lists, maps with string keys and " +
                                        "ByteArray can cross")
        }
        return if (bytes.isEmpty()) "{\"ok\":true,\"value\":$tree}"
        else "{\"ok\":true,\"value\":$tree,\"bytes\":[$bytes]}"
    }

    // What a throwable looks like on the JS side: a NativeModuleException as given; running out of
    // memory is a RangeError, like the runtime's other out-of-memory errors; any other is named after
    // its simple class name (anonymous classes have none: Error)
    private fun failure(error: Throwable): String {
        if (error is NativeModuleException) return failure(error.name, error.message ?: "", error.code)
        if (error is OutOfMemoryError) return failure("RangeError", outOfMemoryText(error))
        return failure(error.javaClass.simpleName.ifEmpty { "Error" }, error.message ?: "")
    }

    private fun failure(name: String, message: String, code: Int? = null): String {
        val text = StringBuilder("{\"ok\":false,\"error\":{\"name\":")
            .append(JSONObject.quote(name.ifEmpty { "Error" }))
            .append(",\"message\":").append(JSONObject.quote(if (hasLoneSurrogate(message)) "" else message))
        if (code != null) text.append(",\"code\":").append(code)
        return text.append("}}").toString()
    }

    // Arguments from JS: tree is the argument list (binary positions are null), bytes is the
    // [position, base64] table. Each binary position gets its ByteArray, in place: the lists and maps
    // are the ones Packed.decode made for this call
    private fun incoming(tree: Any?, bytes: Any?): List<Any?> {
        @Suppress("UNCHECKED_CAST")
        val arguments = tree as? MutableList<Any?> ?: return emptyList()
        if (bytes is List<*>) {
            for (entry in bytes) {
                if (entry !is List<*> || entry.size != 2) continue
                val path = entry[0] as? List<*> ?: continue
                val text = entry[1] as? String ?: continue
                place(arguments, path, Base64.decode(text, Base64.DEFAULT))
            }
        }
        return arguments
    }

    // Put data at path inside root; a path that leads nowhere is ignored
    @Suppress("UNCHECKED_CAST")
    private fun place(root: MutableList<Any?>, path: List<*>, data: ByteArray) {
        if (path.isEmpty()) return
        var node: Any? = root
        for (i in 0 until path.size - 1) {
            val step = path[i]
            node = when {
                node is List<*> && step is Double -> node.getOrNull(step.toInt())
                node is Map<*, *> && step is String -> node[step]
                else -> return
            }
        }
        val last = path.last()
        if (node is MutableList<*> && last is Double) {
            val index = last.toInt()
            if (index in node.indices) (node as MutableList<Any?>)[index] = data
        } else if (node is MutableMap<*, *> && last is String && node.containsKey(last)) {
            (node as MutableMap<String, Any?>)[last] = data
        }
    }

    companion object {
        // The value of the <meta-data> naming a provider class
        const val PROVIDER_VALUE = "nacre.module.provider"
        private const val EVENT = "@nativemodule"
        // Nesting this deep usually means a container contains itself
        private const val MAX_DEPTH = 256

        private fun label(module: String, method: String) = "native module \"$module\" method \"$method\""

        private fun quoteList(names: List<String>) = names.joinToString(",", "[", "]") { JSONObject.quote(it) }

        private fun pathJson(path: List<Any>) =
            path.joinToString(",", "[", "]") { if (it is String) JSONObject.quote(it) else it.toString() }

        // A position as used in error messages: [0].items[2]
        private fun describePath(path: List<Any>): String {
            if (path.isEmpty()) return "the value itself"
            val text = StringBuilder()
            for (step in path) {
                when {
                    step is Int -> text.append('[').append(step).append(']')
                    text.isEmpty() -> text.append(step)
                    else -> text.append('.').append(step)
                }
            }
            return text.toString()
        }

        private fun hasLoneSurrogate(text: String): Boolean {
            var i = 0
            while (i < text.length) {
                val c = text[i]
                if (Character.isHighSurrogate(c)) {
                    if (i + 1 >= text.length || !Character.isLowSurrogate(text[i + 1])) return true
                    i += 2
                    continue
                }
                if (Character.isLowSurrogate(c)) return true
                i++
            }
            return false
        }
    }
}
