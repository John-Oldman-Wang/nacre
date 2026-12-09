// Toast: a short line of text the system shows on top of every App for a few seconds. The JS side
// is in builtin/parts/61-toast.js.
//
// Only text toasts. The App's own context is used (JS passes none). text and duration are written
// through to the Java Toast and handed to the system at show(). The system's callbacks
// (Toast.Callback, Android 11 and later) are installed when the toast is created and their events
// are always sent: JS holds a toast from show() until close, so it needs close whether or not
// anyone listens.
package nacre.runtime

import android.widget.Toast

internal class ToastDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(Toast::class.java to "Toast")

    private val durations = EnumTable("short" to Toast.LENGTH_SHORT, "long" to Toast.LENGTH_LONG)

    override val enums: Map<String, EnumTable<*>> = mapOf("toastDuration" to durations)

    // args: [text, duration], already checked and converted in JS
    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? {
        if (className != "Toast") return null
        val text = args.getOrNull(0) as? String ?: throw NacreTypeError("text: expected a string")
        val toast = Toast(host.app)
        toast.setText(text)
        toast.duration = durations.forArgument("duration", args.getOrNull(1))
        // Posted by Java to the looper of the thread that created the toast: the main thread
        toast.addCallback(object : Toast.Callback() {
            override fun onToastShown() { host.emitter.plain(toast, "show") }
            override fun onToastHidden() { host.emitter.plain(toast, "close") }
        })
        return toast
    }

    override fun write(target: Any, name: String, value: Any?): Boolean {
        val toast = target as? Toast ?: return false
        when (name) {
            "text" -> toast.setText(value as? String ?: throw NacreTypeError("text: expected a string"))
            "duration" -> toast.duration = durations.forProperty("duration", value)
            else -> return false
        }
        return true
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        val toast = target as? Toast ?: return null
        when (name) {
            "show" -> toast.show()
            "cancel" -> toast.cancel()
            else -> return null
        }
        return "null"
    }
}
