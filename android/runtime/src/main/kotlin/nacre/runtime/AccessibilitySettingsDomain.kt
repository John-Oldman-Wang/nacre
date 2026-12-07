// The user's accessibility settings on AccessibilityManager: the screen reader's focus box (color and
// thickness, Android 12 and later), audio description (Android 13 and later), high contrast text
// (Android 16 and later), and the change events of the last two. The JS side is in
// builtin/parts/51-accessibility-settings.js; the rest of AccessibilityManager is in
// AccessibilityDomain.kt.
//
// Every read asks the system (the user changes these in Settings). The focus box has no change
// notification in Java, so it has no event. The two listeners are added when JS first listens and
// removed when the last listener goes; they run on the main thread and are dispatched on the next
// turn.
package nacre.runtime

import android.os.Build
import android.view.accessibility.AccessibilityManager
import androidx.annotation.RequiresApi

internal class AccessibilitySettingsDomain(host: DomainHost) : Domain(host) {

    // Registered again here (same JS class name) so that NativeBridge also asks this domain
    override val classes: Map<Class<*>, String> = mapOf(AccessibilityManager::class.java to "AccessibilityManager")

    // ---- Reading ----

    override fun read(target: Any, name: String): String? {
        val manager = target as? AccessibilityManager ?: return null
        return when (name) {
            // Unsigned ARGB; JS turns it into a color string
            "accessibilityFocusColor" -> {
                if (Build.VERSION.SDK_INT < 31) return null
                (manager.accessibilityFocusColor.toLong() and 0xFFFFFFFFL).toString()
            }
            // Java gives pixels; dp here (the manager is per process, not per activity, so the App's
            // display density is used)
            "accessibilityFocusStrokeWidth" -> {
                if (Build.VERSION.SDK_INT < 31) return null
                (manager.accessibilityFocusStrokeWidth / host.app.resources.displayMetrics.density).toDouble().toString()
            }
            "isAudioDescriptionRequested" -> {
                if (Build.VERSION.SDK_INT < 33) return null
                manager.isAudioDescriptionRequested.toString()
            }
            "isHighContrastTextEnabled" -> {
                if (Build.VERSION.SDK_INT < 36) return null
                manager.isHighContrastTextEnabled.toString()
            }
            else -> null
        }
    }

    // ---- Events ----

    // Created on first use: the listener interfaces only exist from Android 13 / 16, so they are not
    // touched on older systems
    private var audioDescriptionListener: Any? = null
    private var highContrastListener: Any? = null

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val manager = target as? AccessibilityManager ?: return false
        when (type) {
            "audiodescriptionrequestedchange" -> {
                if (Build.VERSION.SDK_INT < 33) return false
                subscribeAudioDescription(manager, on)
            }
            "highcontrasttextenabledchange" -> {
                if (Build.VERSION.SDK_INT < 36) return false
                subscribeHighContrast(manager, on)
            }
            else -> return false
        }
        return true
    }

    @RequiresApi(33)
    private fun subscribeAudioDescription(manager: AccessibilityManager, on: Boolean) {
        if (on) {
            if (audioDescriptionListener != null) return
            val listener = AccessibilityManager.AudioDescriptionRequestedChangeListener {
                host.emitter.plain(manager, "audiodescriptionrequestedchange")
            }
            manager.addAudioDescriptionRequestedChangeListener(host.app.mainExecutor, listener)
            audioDescriptionListener = listener
        } else {
            val listener = audioDescriptionListener as? AccessibilityManager.AudioDescriptionRequestedChangeListener ?: return
            manager.removeAudioDescriptionRequestedChangeListener(listener)
            audioDescriptionListener = null
        }
    }

    @RequiresApi(36)
    private fun subscribeHighContrast(manager: AccessibilityManager, on: Boolean) {
        if (on) {
            if (highContrastListener != null) return
            val listener = AccessibilityManager.HighContrastTextStateChangeListener {
                host.emitter.plain(manager, "highcontrasttextenabledchange")
            }
            manager.addHighContrastTextStateChangeListener(host.app.mainExecutor, listener)
            highContrastListener = listener
        } else {
            val listener = highContrastListener as? AccessibilityManager.HighContrastTextStateChangeListener ?: return
            manager.removeHighContrastTextStateChangeListener(listener)
            highContrastListener = null
        }
    }

    override fun close() {
        val manager = host.app.getSystemService(AccessibilityManager::class.java) ?: return
        if (Build.VERSION.SDK_INT >= 33) subscribeAudioDescription(manager, false)
        if (Build.VERSION.SDK_INT >= 36) subscribeHighContrast(manager, false)
    }
}
