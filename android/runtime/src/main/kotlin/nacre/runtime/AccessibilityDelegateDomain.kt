// Accessibility, second part: the delegate the runtime puts on a view, and what JS sets through it.
// The role (the class name the screen reader takes the role from), whether the view can be checked
// and is, the actions it offers, the accessibilityaction event, performing an action, and the screen
// reader's focus. The JS side is in builtin/parts/52-accessibility-delegate.js.
//
// Java only lets a subclass change these (getAccessibilityClassName has no setter), and JS does not
// implement Java classes, so the runtime puts one fixed delegate of its own on the view, wrapping
// whatever delegate the view already had. Only on views that use one of these (the first write, or
// the first listener): View.isImportantForAccessibility counts any view with a delegate as one the
// screen reader sees, so a delegate on every view would put every empty layout in its tree.
//
// RecyclerView: while accessibility is on, binding a cell keeps the cell's current delegate
// (ItemDelegate.saveOriginalDelegate, anything but itself) and puts its own in front; recycling
// restores the kept one. Ours must never go in front of RecyclerView's: when the list binds the same
// cell again in place it would keep ours, which hands calls to RecyclerView's, which hands them back
// to ours. So on a cell that RecyclerView's delegate is in front of, ours is not put on: if it was on
// before the list bound the cell it is already inside; if not, it goes on with the first write after
// the cell is recycled (RecyclerView has taken its own off by then), normally in bindview.
//
// What JS sets is kept per view and applied every time the system builds the node or an event.
// WebView's content comes from its own node provider, which the delegate does not change.
package nacre.runtime

import android.annotation.SuppressLint
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction
import android.view.accessibility.AccessibilityNodeProvider
import androidx.core.view.ViewCompat
import androidx.recyclerview.widget.RecyclerViewAccessibilityDelegate
import org.json.JSONObject
import java.util.WeakHashMap

internal class AccessibilityDelegateDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(View::class.java to "View")

    // ---- Enums ----

    // Role names (Web ARIA, plus four Android has that ARIA lacks) -> the class name TalkBack takes
    // the role from. TalkBack recognizes a class name when it is exactly one of the names it knows,
    // or a class it can load in its own process that extends one of them: framework classes, not
    // the App's
    private val roles = EnumTable(
        "none" to "android.view.View",
        "button" to "android.widget.Button",
        "togglebutton" to "android.widget.ToggleButton",
        "checkbox" to "android.widget.CheckBox",
        "radio" to "android.widget.RadioButton",
        "switch" to "android.widget.Switch",
        "img" to "android.widget.ImageView",
        "textbox" to "android.widget.EditText",
        "slider" to "android.widget.SeekBar",
        "progressbar" to "android.widget.ProgressBar",
        "combobox" to "android.widget.Spinner",
        "spinbutton" to "android.widget.NumberPicker",
        "list" to "android.widget.ListView",
        "grid" to "android.widget.GridView",
        "tablist" to "android.widget.TabWidget",
        "pager" to "androidx.viewpager.widget.ViewPager",
        "scrollview" to "android.widget.ScrollView",
        "horizontalscrollview" to "android.widget.HorizontalScrollView",
    )

    // The standard actions that take no arguments (AccessibilityAction.ACTION_*). Those that need
    // arguments (set text, set selection, set progress, scroll to a position...) are not here
    private val actions = EnumTable(
        *buildList<Pair<String, AccessibilityAction>> {
            add("accessibilityFocus" to AccessibilityAction.ACTION_ACCESSIBILITY_FOCUS)
            add("clearAccessibilityFocus" to AccessibilityAction.ACTION_CLEAR_ACCESSIBILITY_FOCUS)
            add("clearFocus" to AccessibilityAction.ACTION_CLEAR_FOCUS)
            add("clearSelection" to AccessibilityAction.ACTION_CLEAR_SELECTION)
            add("click" to AccessibilityAction.ACTION_CLICK)
            add("collapse" to AccessibilityAction.ACTION_COLLAPSE)
            add("contextClick" to AccessibilityAction.ACTION_CONTEXT_CLICK)
            add("copy" to AccessibilityAction.ACTION_COPY)
            add("cut" to AccessibilityAction.ACTION_CUT)
            add("dismiss" to AccessibilityAction.ACTION_DISMISS)
            add("expand" to AccessibilityAction.ACTION_EXPAND)
            add("focus" to AccessibilityAction.ACTION_FOCUS)
            add("hideTooltip" to AccessibilityAction.ACTION_HIDE_TOOLTIP)
            add("imeEnter" to AccessibilityAction.ACTION_IME_ENTER)
            add("longClick" to AccessibilityAction.ACTION_LONG_CLICK)
            add("pageDown" to AccessibilityAction.ACTION_PAGE_DOWN)
            add("pageLeft" to AccessibilityAction.ACTION_PAGE_LEFT)
            add("pageRight" to AccessibilityAction.ACTION_PAGE_RIGHT)
            add("pageUp" to AccessibilityAction.ACTION_PAGE_UP)
            add("paste" to AccessibilityAction.ACTION_PASTE)
            add("pressAndHold" to AccessibilityAction.ACTION_PRESS_AND_HOLD)
            add("scrollBackward" to AccessibilityAction.ACTION_SCROLL_BACKWARD)
            add("scrollDown" to AccessibilityAction.ACTION_SCROLL_DOWN)
            add("scrollForward" to AccessibilityAction.ACTION_SCROLL_FORWARD)
            add("scrollLeft" to AccessibilityAction.ACTION_SCROLL_LEFT)
            add("scrollRight" to AccessibilityAction.ACTION_SCROLL_RIGHT)
            add("scrollUp" to AccessibilityAction.ACTION_SCROLL_UP)
            add("select" to AccessibilityAction.ACTION_SELECT)
            add("showOnScreen" to AccessibilityAction.ACTION_SHOW_ON_SCREEN)
            add("showTooltip" to AccessibilityAction.ACTION_SHOW_TOOLTIP)
            if (Build.VERSION.SDK_INT >= 32) {
                add("dragStart" to AccessibilityAction.ACTION_DRAG_START)
                add("dragDrop" to AccessibilityAction.ACTION_DRAG_DROP)
                add("dragCancel" to AccessibilityAction.ACTION_DRAG_CANCEL)
            }
            if (Build.VERSION.SDK_INT >= 33) {
                add("showTextSuggestions" to AccessibilityAction.ACTION_SHOW_TEXT_SUGGESTIONS)
            }
        }.toTypedArray(),
    )

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "accessibilityRole" to roles,
        "accessibilityAction" to actions,
    )

    // ---- What JS set, kept per view ----

    // One entry of the action list: a standard action or a custom one, with its label
    private class Entry(val action: AccessibilityAction?, val custom: String?, val label: String?)

    // Custom action ids: one per name, for the whole process. Not resource ids (the runtime is a
    // library), so they come from a range of their own that no standard action uses
    private val customIds = HashMap<String, Int>()
    private fun customId(name: String): Int = customIds.getOrPut(name) { CUSTOM_ID_BASE + customIds.size }

    private val handler = Handler(Looper.getMainLooper())

    // What JS set on one view, and whether our delegate has been put on it
    private class State {
        var role: String? = null
        // null: leave it as the view has it (none of the runtime's views can be checked);
        // CHECKED_TRUE / CHECKED_FALSE / CHECKED_PARTIAL
        var checked: Int? = null
        var entries: List<Entry> = emptyList()
        var wantsAction = false
        var wantsFocus = false
        var wantsBlur = false
        var delegate: Delegate? = null
    }

    private inner class Delegate(private val inner: View.AccessibilityDelegate?, private val state: State) :
        View.AccessibilityDelegate() {
        private val role get() = state.role
        private val checked get() = state.checked
        private val entries get() = state.entries
        private val wantsAction get() = state.wantsAction
        private val wantsFocus get() = state.wantsFocus
        private val wantsBlur get() = state.wantsBlur

        override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
            if (inner != null) inner.onInitializeAccessibilityNodeInfo(host, info)
            else super.onInitializeAccessibilityNodeInfo(host, info)
            role?.let { info.className = it }
            checked?.let { state ->
                info.isCheckable = true
                if (Build.VERSION.SDK_INT >= 36) info.setChecked(nodeChecked(state))
                else setCheckedBefore36(info, state == CHECKED_TRUE)
            }
            // A switch says on or off the way the system's Switch does: Switch puts the system's
            // "On" / "Off" in its state description, and without one the screen reader uses the
            // check box words. One JS wrote still wins
            if (usesSwitchDefault(host, state)) {
                switchStateDescription(host, checked == CHECKED_TRUE)?.let { info.stateDescription = it }
            }
            for (e in entries) {
                val id = e.action?.id ?: customId(e.custom!!)
                // A label replaces how a standard action is announced; adding an action with an
                // id that is already there replaces it
                info.addAction(if (e.action != null && e.label == null) e.action else AccessibilityAction(id, e.label))
            }
        }

        override fun onInitializeAccessibilityEvent(host: View, event: AccessibilityEvent) {
            if (inner != null) inner.onInitializeAccessibilityEvent(host, event)
            else super.onInitializeAccessibilityEvent(host, event)
            role?.let { event.className = it }
            checked?.let { event.isChecked = it == CHECKED_TRUE }
        }

        override fun sendAccessibilityEvent(host: View, eventType: Int) {
            // "Clicked" is sent right after the click listener, but JS gets click on the next
            // turn: sent now, the screen reader would read the state from before JS handled the
            // click (a switch still off). Sent one turn later, after JS's click
            if (eventType == AccessibilityEvent.TYPE_VIEW_CLICKED) {
                handler.post { forwardSend(host, eventType) }
                return
            }
            forwardSend(host, eventType)
        }

        private fun forwardSend(host: View, eventType: Int) {
            if (inner != null) inner.sendAccessibilityEvent(host, eventType)
            else super.sendAccessibilityEvent(host, eventType)
        }

        override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean {
            val custom = entries.firstOrNull { it.custom != null && customId(it.custom) == action }?.custom
            if (custom != null) {
                // A custom action has no default step: dispatching it is handling it
                if (wantsAction) emitAction(host, null, custom)
                return true
            }
            if (wantsAction) {
                val name = actions.names.firstOrNull { actionOf(it).id == action }
                if (name != null && emitAction(host, name, null)) return true
            }
            return if (inner != null) inner.performAccessibilityAction(host, action, args)
            else super.performAccessibilityAction(host, action, args)
        }

        // Every event the view sends ends up here, including the two the screen reader's focus
        // sends: View.requestAccessibilityFocus sends "focused" through sendAccessibilityEvent
        // (which comes here next), View.clearAccessibilityFocus sends "focus cleared" straight here
        override fun sendAccessibilityEventUnchecked(host: View, event: AccessibilityEvent) {
            when (event.eventType) {
                AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED ->
                    if (wantsFocus) this@AccessibilityDelegateDomain.host.emitter.plain(host, "accessibilityfocus")
                AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED ->
                    if (wantsBlur) this@AccessibilityDelegateDomain.host.emitter.plain(host, "accessibilityblur")
            }
            if (inner != null) inner.sendAccessibilityEventUnchecked(host, event)
            else super.sendAccessibilityEventUnchecked(host, event)
        }

        // The rest only passes through to the delegate the view had

        override fun dispatchPopulateAccessibilityEvent(host: View, event: AccessibilityEvent): Boolean =
            inner?.dispatchPopulateAccessibilityEvent(host, event) ?: super.dispatchPopulateAccessibilityEvent(host, event)

        override fun onPopulateAccessibilityEvent(host: View, event: AccessibilityEvent) {
            if (inner != null) inner.onPopulateAccessibilityEvent(host, event)
            else super.onPopulateAccessibilityEvent(host, event)
        }

        override fun onRequestSendAccessibilityEvent(host: ViewGroup, child: View, event: AccessibilityEvent): Boolean =
            inner?.onRequestSendAccessibilityEvent(host, child, event) ?: super.onRequestSendAccessibilityEvent(host, child, event)

        override fun getAccessibilityNodeProvider(host: View): AccessibilityNodeProvider? =
            if (inner != null) inner.getAccessibilityNodeProvider(host) else super.getAccessibilityNodeProvider(host)

        override fun addExtraDataToAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo, extraDataKey: String,
                                                         arguments: Bundle?) {
            if (inner != null) inner.addExtraDataToAccessibilityNodeInfo(host, info, extraDataKey, arguments)
            else super.addExtraDataToAccessibilityNodeInfo(host, info, extraDataKey, arguments)
        }
    }

    // Dispatches accessibilityaction on the spot; returns whether a listener canceled it. Only a
    // standard action can be canceled: a custom one has no default step to skip
    private fun emitAction(view: View, action: String?, custom: String?): Boolean {
        val json = if (action != null) "{\"action\":${JSONObject.quote(action)}}" else "{\"custom\":${JSONObject.quote(custom)}}"
        return host.emitter.jsonNow(view, "accessibilityaction", json, "AccessibilityActionEvent", action != null)
    }

    private fun actionOf(name: String): AccessibilityAction = actions.forArgument("accessibilityAction", name)

    // What JS set, per view (looked up here, not through getAccessibilityDelegate: RecyclerView puts
    // its own in front of a bound cell's)
    private val states = WeakHashMap<View, State>()

    // The view's state, with our delegate put on it (see the top of the file)
    private fun ensure(view: View): State {
        val state = states.getOrPut(view) { State() }
        val current = view.accessibilityDelegate
        if (current != null && current === state.delegate) return state
        if (ViewCompat.getAccessibilityDelegate(view) is RecyclerViewAccessibilityDelegate.ItemDelegate) {
            // A bound cell: ours is inside RecyclerView's if it was on before the list bound it
            // (RecyclerView only ever keeps what was there); if not, it waits until the cell is
            // recycled
            return state
        }
        val d = Delegate(current, state)
        view.accessibilityDelegate = d
        state.delegate = d
        return state
    }

    // Tells the screen reader that what it read from this view changed
    private fun changed(view: View, type: Int = AccessibilityEvent.CONTENT_CHANGE_TYPE_UNDEFINED) {
        view.parent?.notifySubtreeAccessibilityStateChanged(view, view, type)
    }

    // ---- Reading ----

    override fun read(target: Any, name: String): String? {
        if (name != "isAccessibilityFocused") return null
        val view = target as? View ?: return null
        return view.isAccessibilityFocused.toString()
    }

    // ---- Writing (JS has already checked names and shapes; this side only validates) ----

    override fun write(target: Any, name: String, value: Any?): Boolean {
        if (name != "accessibilityRole" && name != "accessibilityChecked" && name != "accessibilityActions") return false
        val view = target as? View ?: return false
        // Writing the "nothing" value to a view that never used these does not need a delegate
        val nothing = value == null || (value is List<*> && value.isEmpty())
        if (nothing && states[view] == null) return true
        val d = ensure(view)
        when (name) {
            "accessibilityRole" -> {
                d.role = if (value == null) null else roles.forProperty(name, value)
                changed(view)
            }
            "accessibilityChecked" -> {
                d.checked = when (value) {
                    null -> null
                    true -> CHECKED_TRUE
                    false -> CHECKED_FALSE
                    "partial" -> {
                        if (Build.VERSION.SDK_INT < 36) throw NacreTypeError("$name: \"partial\" needs Android 16 or later")
                        CHECKED_PARTIAL
                    }
                    else -> throw NacreTypeError("$name: expected true, false, \"partial\" or null")
                }
                // A switch on its default description reports what Switch reports when it is
                // toggled: the state description changed
                changed(view, when {
                    usesSwitchDefault(view, d) -> AccessibilityEvent.CONTENT_CHANGE_TYPE_STATE_DESCRIPTION
                    Build.VERSION.SDK_INT >= 36 -> AccessibilityEvent.CONTENT_CHANGE_TYPE_CHECKED
                    else -> AccessibilityEvent.CONTENT_CHANGE_TYPE_UNDEFINED
                })
            }
            "accessibilityActions" -> {
                val list = value as? List<*> ?: throw NacreTypeError("$name: expected an array of actions")
                d.entries = list.mapIndexed { i, item ->
                    val parts = item as? List<*>
                    val kind = parts?.getOrNull(0)
                    val entryName = parts?.getOrNull(1) as? String
                    val label = parts?.getOrNull(2)
                    if (entryName == null || (label != null && label !is String)) {
                        throw NacreTypeError("$name[$i]: expected [kind, name, label]")
                    }
                    when (kind) {
                        "action" -> Entry(actions.forArgument("$name[$i].action", entryName), null, label as String?)
                        "custom" -> {
                            if (entryName.isEmpty() || label == null || (label as String).isEmpty()) {
                                throw NacreTypeError("$name[$i]: a custom action needs a name and a label")
                            }
                            Entry(null, entryName, label)
                        }
                        else -> throw NacreTypeError("$name[$i]: expected kind action or custom")
                    }
                }
                changed(view)
            }
        }
        return true
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (name != "performAccessibilityAction") return null
        val view = target as? View ?: return null
        val action = actionOf(args.getOrNull(0) as? String ?: throw NacreTypeError("$name: expected an action name"))
        return view.performAccessibilityAction(action.id, null).toString()
    }

    // ---- Events ----

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (type != "accessibilityaction" && type != "accessibilityfocus" && type != "accessibilityblur") return false
        val view = target as? View ?: return false
        val d = if (on) ensure(view) else states[view] ?: return true
        when (type) {
            "accessibilityaction" -> d.wantsAction = on
            "accessibilityfocus" -> d.wantsFocus = on
            "accessibilityblur" -> d.wantsBlur = on
        }
        return true
    }

    // The switch role, checked or not, and no state description from JS
    private fun usesSwitchDefault(view: View, state: State): Boolean =
        state.role == SWITCH_CLASS && (state.checked == CHECKED_TRUE || state.checked == CHECKED_FALSE) &&
            view.stateDescription.isNullOrEmpty()

    // The words Switch itself uses (com.android.internal.R.string.capital_on / capital_off), in the
    // view's own resources so a per-App language applies. Not public: if a system has no such
    // string, nothing is added
    @SuppressLint("DiscouragedApi")
    private fun switchStateDescription(view: View, on: Boolean): CharSequence? {
        val res = view.resources
        val id = res.getIdentifier(if (on) "capital_on" else "capital_off", "string", "android")
        return if (id == 0) null else res.getString(id)
    }

    // Before Android 16 a node is only checked or not (the boolean setter is deprecated from 16)
    @Suppress("DEPRECATION")
    private fun setCheckedBefore36(info: AccessibilityNodeInfo, checked: Boolean) {
        info.isChecked = checked
    }

    private fun nodeChecked(state: Int): Int = when (state) {
        CHECKED_TRUE -> AccessibilityNodeInfo.CHECKED_STATE_TRUE
        CHECKED_PARTIAL -> AccessibilityNodeInfo.CHECKED_STATE_PARTIAL
        else -> AccessibilityNodeInfo.CHECKED_STATE_FALSE
    }

    private companion object {
        const val CHECKED_FALSE = 0
        const val CHECKED_TRUE = 1
        const val CHECKED_PARTIAL = 2
        const val SWITCH_CLASS = "android.widget.Switch"
        // Custom action ids start here (the same range React Native uses): far from the standard
        // actions' bit values and from the android.R.id values the newer standard actions have
        const val CUSTOM_ID_BASE = 0x3f000000
    }
}
