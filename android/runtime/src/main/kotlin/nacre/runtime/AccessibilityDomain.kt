// The accessibility group: screen reader (TalkBack) state on View, and AccessibilityManager
// (application.accessibilityManager). The JS side is in builtin/parts/44-accessibility.js.
//
// The View and Application classes are registered by other domains too; they are registered again
// here (same JS class names) so that NativeBridge also asks this domain about their members.
//
// Following the general rules for binding classes: state on View is kept in JS, and when the view
// is attached JS sets it here in registration order. JS has already checked types and enum names on
// the spot; this side only validates. Names starting with @ are internal to 44-accessibility.js,
// not API.
package nacre.runtime

import android.app.Application
import android.os.Build
import android.view.View
import android.view.accessibility.AccessibilityManager

internal class AccessibilityDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        View::class.java to "View",
        AccessibilityManager::class.java to "AccessibilityManager",
        // application.accessibilityManager is taken from the App itself, so the App's members ask
        // here too
        Application::class.java to "Application",
    )

    // ---- Enums ----

    private val importance = EnumTable(
        "auto" to View.IMPORTANT_FOR_ACCESSIBILITY_AUTO,
        "yes" to View.IMPORTANT_FOR_ACCESSIBILITY_YES,
        "no" to View.IMPORTANT_FOR_ACCESSIBILITY_NO,
        "noHideDescendants" to View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS,
    )

    private val liveRegions = EnumTable(
        "none" to View.ACCESSIBILITY_LIVE_REGION_NONE,
        "polite" to View.ACCESSIBILITY_LIVE_REGION_POLITE,
        "assertive" to View.ACCESSIBILITY_LIVE_REGION_ASSERTIVE,
    )

    // View.ACCESSIBILITY_DATA_SENSITIVE_* (Android 14 and later). The constants are inlined as
    // numbers at compile time, so this table can be built on older systems too; the property that
    // uses it is only defined from 14 (JS asks @hasDataSensitive first)
    private val dataSensitivity = EnumTable(
        "auto" to View.ACCESSIBILITY_DATA_SENSITIVE_AUTO,
        "yes" to View.ACCESSIBILITY_DATA_SENSITIVE_YES,
        "no" to View.ACCESSIBILITY_DATA_SENSITIVE_NO,
    )

    // The second argument of getRecommendedTimeoutMillis: what this UI contains (a bitmask; in JS
    // an array of names)
    private val contents = EnumTable(
        "icons" to AccessibilityManager.FLAG_CONTENT_ICONS,
        "text" to AccessibilityManager.FLAG_CONTENT_TEXT,
        "controls" to AccessibilityManager.FLAG_CONTENT_CONTROLS,
    )

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "importantForAccessibility" to importance,
        "accessibilityLiveRegion" to liveRegions,
        "accessibilityDataSensitive" to dataSensitivity,
        "accessibilityContent" to contents,
    )

    // ---- Reading arguments (JS has already converted them; this side only validates) ----

    private fun bool(value: Any?, where: String): Boolean =
        value as? Boolean ?: throw NacreTypeError("$where: expected a boolean")

    private fun text(value: Any?, where: String): String? {
        if (value != null && value !is String) throw NacreTypeError("$where: expected a string or null")
        return value as String?
    }

    private fun int(value: Any?, where: String): Int {
        val n = value as? Double
        if (n == null || !n.isFinite() || n != Math.floor(n) || n < Int.MIN_VALUE || n > Int.MAX_VALUE) {
            throw NacreTypeError("$where: expected an integer")
        }
        return n.toInt()
    }

    // The three that point at another view: JS passes that view's id (issued by the layout group);
    // null points at nothing
    private fun viewId(value: Any?, where: String): Int = if (value == null) View.NO_ID else int(value, where)

    // When Java sets names, titles and the like, it also changes importantForAccessibility from
    // AUTO to YES (measured on Android 17: contentDescription, stateDescription and
    // accessibilityPaneTitle do, the others do not; all of them are wrapped in case other versions
    // do it too). After setting, the original value is restored, and JS sets it once more by the
    // rule "with 'auto', YES if there is a name" (effectiveImportance in 44-accessibility.js): Java
    // itself does not change it back after the name is cleared, so the screen reader would stop on
    // an empty view that reads nothing
    private inline fun keepImportance(view: View, set: () -> Unit) {
        val before = view.importantForAccessibility
        set()
        if (view.importantForAccessibility != before) view.importantForAccessibility = before
    }

    // ---- Reading ----

    override fun read(target: Any, name: String): String? {
        val manager = target as? AccessibilityManager ?: return null
        return when (name) {
            "isEnabled" -> manager.isEnabled.toString()
            "isTouchExplorationEnabled" -> manager.isTouchExplorationEnabled.toString()
            else -> null
        }
    }

    // ---- Writing ----

    override fun write(target: Any, name: String, value: Any?): Boolean {
        val view = target as? View ?: return false
        when (name) {
            "contentDescription" -> keepImportance(view) { view.contentDescription = text(value, name) }
            "stateDescription" -> keepImportance(view) { view.stateDescription = text(value, name) }
            "tooltipText" -> keepImportance(view) { view.tooltipText = text(value, name) }
            "accessibilityPaneTitle" -> keepImportance(view) { view.accessibilityPaneTitle = text(value, name) }
            "isAccessibilityHeading" -> keepImportance(view) { view.isAccessibilityHeading = bool(value, name) }
            "isScreenReaderFocusable" -> keepImportance(view) { view.isScreenReaderFocusable = bool(value, name) }
            "accessibilityLiveRegion" ->
                keepImportance(view) { view.accessibilityLiveRegion = liveRegions.forProperty(name, value) }
            "importantForAccessibility" -> view.importantForAccessibility = importance.forProperty(name, value)
            "accessibilityDataSensitive" -> {
                if (Build.VERSION.SDK_INT < 34) throw NacreTypeError("$name: needs Android 14 or later")
                keepImportance(view) { view.setAccessibilityDataSensitive(dataSensitivity.forProperty(name, value)) }
            }
            "labelFor" -> view.labelFor = viewId(value, name)
            "accessibilityTraversalBefore" -> view.accessibilityTraversalBefore = viewId(value, name)
            "accessibilityTraversalAfter" -> view.accessibilityTraversalAfter = viewId(value, name)
            else -> return false
        }
        return true
    }

    // ---- AccessibilityManager ----

    // One per process (a system service, not tied to an activity)
    private val manager: AccessibilityManager by lazy {
        host.app.getSystemService(AccessibilityManager::class.java)
    }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Application && name == "accessibilityManager") return manager
        return NOT_MINE
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        val manager = target as? AccessibilityManager ?: return null
        return when (name) {
            // [duration (ms), content names...]: longer when the user adjusted "Time to take
            // action" in the accessibility settings
            "getRecommendedTimeoutMillis" -> {
                val original = int(args.getOrNull(0), "$name: originalTimeout")
                if (original < 0) throw NacreTypeError("$name: originalTimeout must be 0 or more")
                val names = args.getOrNull(1) as? List<*> ?: throw NacreTypeError("$name: expected an array of content names")
                var flags = 0
                for (n in names) flags = flags or contents.forArgument(name, n)
                manager.getRecommendedTimeoutMillis(original, flags).toString()
            }
            // Interrupts what the screen reader is reading. When no accessibility service is on
            // nothing is being read, so this does nothing (Java would throw IllegalStateException
            // on the main thread here, to remind the caller to check isEnabled first)
            "interrupt" -> {
                if (manager.isEnabled) manager.interrupt()
                "null"
            }
            else -> null
        }
    }

    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? {
        if (className != "@accessibility") return null
        return when (name) {
            "hasDataSensitive" -> (Build.VERSION.SDK_INT >= 34).toString()
            else -> null
        }
    }

    // ---- Events ----

    private val stateListener = AccessibilityManager.AccessibilityStateChangeListener {
        host.emitter.plain(manager, "enabledchange")
    }
    private val explorationListener = AccessibilityManager.TouchExplorationStateChangeListener {
        host.emitter.plain(manager, "touchexplorationenabledchange")
    }

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val manager = target as? AccessibilityManager ?: return false
        when (type) {
            "enabledchange" ->
                if (on) manager.addAccessibilityStateChangeListener(stateListener)
                else manager.removeAccessibilityStateChangeListener(stateListener)
            "touchexplorationenabledchange" ->
                if (on) manager.addTouchExplorationStateChangeListener(explorationListener)
                else manager.removeTouchExplorationStateChangeListener(explorationListener)
            else -> return false
        }
        return true
    }

    override fun close() {
        manager.removeAccessibilityStateChangeListener(stateListener)
        manager.removeTouchExplorationStateChangeListener(explorationListener)
    }
}
