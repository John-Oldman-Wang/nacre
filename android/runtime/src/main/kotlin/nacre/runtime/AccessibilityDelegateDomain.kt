// Accessibility, second and third parts: the delegate the runtime puts on a view, and what JS sets
// through it. The role (the class name the screen reader takes the role from) and its description,
// whether the view can be checked and is, whether it is expanded, the range of a slider or progress
// bar, its place in a collection, the actions it offers (adding, relabeling, removing one the system
// adds), the accessibilityaction event with the arguments of the actions that take them, performing
// an action, and the screen reader's focus. isSelected is here too, without the delegate (View has a
// setter). The JS side is in builtin/parts/52-accessibility-delegate.js.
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
// RecyclerView's ItemDelegate asks the layout manager for the cell's collection item first and then
// the kept delegate, so what JS sets on a cell wins.
//
// What JS set is kept per view and applied every time the system builds the node or an event.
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
import android.view.accessibility.AccessibilityNodeInfo.CollectionInfo
import android.view.accessibility.AccessibilityNodeInfo.CollectionItemInfo
import android.view.accessibility.AccessibilityNodeInfo.RangeInfo
import android.view.accessibility.AccessibilityNodeProvider
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.recyclerview.widget.RecyclerViewAccessibilityDelegate
import org.json.JSONObject
import kotlin.math.roundToInt
import java.lang.ref.WeakReference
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

    // The standard actions (AccessibilityAction.ACTION_*), those that take arguments included; their
    // arguments are in bundleOf / argumentsOf. Not here: setExtendedSelection, whose arguments are
    // positions in other nodes' text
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
            add("moveWindow" to AccessibilityAction.ACTION_MOVE_WINDOW)
            add("nextAtMovementGranularity" to AccessibilityAction.ACTION_NEXT_AT_MOVEMENT_GRANULARITY)
            add("nextHtmlElement" to AccessibilityAction.ACTION_NEXT_HTML_ELEMENT)
            add("pageDown" to AccessibilityAction.ACTION_PAGE_DOWN)
            add("pageLeft" to AccessibilityAction.ACTION_PAGE_LEFT)
            add("pageRight" to AccessibilityAction.ACTION_PAGE_RIGHT)
            add("pageUp" to AccessibilityAction.ACTION_PAGE_UP)
            add("paste" to AccessibilityAction.ACTION_PASTE)
            add("pressAndHold" to AccessibilityAction.ACTION_PRESS_AND_HOLD)
            add("previousAtMovementGranularity" to AccessibilityAction.ACTION_PREVIOUS_AT_MOVEMENT_GRANULARITY)
            add("previousHtmlElement" to AccessibilityAction.ACTION_PREVIOUS_HTML_ELEMENT)
            add("scrollBackward" to AccessibilityAction.ACTION_SCROLL_BACKWARD)
            add("scrollDown" to AccessibilityAction.ACTION_SCROLL_DOWN)
            add("scrollForward" to AccessibilityAction.ACTION_SCROLL_FORWARD)
            add("scrollLeft" to AccessibilityAction.ACTION_SCROLL_LEFT)
            add("scrollRight" to AccessibilityAction.ACTION_SCROLL_RIGHT)
            add("scrollToPosition" to AccessibilityAction.ACTION_SCROLL_TO_POSITION)
            add("scrollUp" to AccessibilityAction.ACTION_SCROLL_UP)
            add("select" to AccessibilityAction.ACTION_SELECT)
            add("setProgress" to AccessibilityAction.ACTION_SET_PROGRESS)
            add("setSelection" to AccessibilityAction.ACTION_SET_SELECTION)
            add("setText" to AccessibilityAction.ACTION_SET_TEXT)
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
            if (Build.VERSION.SDK_INT >= 34) {
                add("scrollInDirection" to AccessibilityAction.ACTION_SCROLL_IN_DIRECTION)
            }
        }.toTypedArray(),
    )

    // How a range is read: whole numbers, decimals, a percentage; without a value from Android 16
    private val rangeTypes = EnumTable(
        *buildList<Pair<String, Int>> {
            add("int" to RangeInfo.RANGE_TYPE_INT)
            add("float" to RangeInfo.RANGE_TYPE_FLOAT)
            add("percent" to RangeInfo.RANGE_TYPE_PERCENT)
            if (Build.VERSION.SDK_INT >= 36) add("indeterminate" to RangeInfo.RANGE_TYPE_INDETERMINATE)
        }.toTypedArray(),
    )

    private val selectionModes = EnumTable(
        "none" to CollectionInfo.SELECTION_MODE_NONE,
        "single" to CollectionInfo.SELECTION_MODE_SINGLE,
        "multiple" to CollectionInfo.SELECTION_MODE_MULTIPLE,
    )

    // Android 16 QPR2 (SDK_INT_FULL 36.1). The constants are inlined as numbers at compile time, so
    // the table can be built on older systems too; JS does not take sortDirection there
    private val sortDirections = EnumTable(
        "none" to CollectionItemInfo.SORT_DIRECTION_NONE,
        "ascending" to CollectionItemInfo.SORT_DIRECTION_ASCENDING,
        "descending" to CollectionItemInfo.SORT_DIRECTION_DESCENDING,
        "other" to CollectionItemInfo.SORT_DIRECTION_OTHER,
    )

    // The arguments of nextAtMovementGranularity / previousAtMovementGranularity
    private val granularities = EnumTable(
        "character" to AccessibilityNodeInfo.MOVEMENT_GRANULARITY_CHARACTER,
        "word" to AccessibilityNodeInfo.MOVEMENT_GRANULARITY_WORD,
        "line" to AccessibilityNodeInfo.MOVEMENT_GRANULARITY_LINE,
        "paragraph" to AccessibilityNodeInfo.MOVEMENT_GRANULARITY_PARAGRAPH,
        "page" to AccessibilityNodeInfo.MOVEMENT_GRANULARITY_PAGE,
    )

    // The argument of scrollInDirection (View.FOCUS_*)
    private val directions = EnumTable(
        "backward" to View.FOCUS_BACKWARD,
        "forward" to View.FOCUS_FORWARD,
        "left" to View.FOCUS_LEFT,
        "up" to View.FOCUS_UP,
        "right" to View.FOCUS_RIGHT,
        "down" to View.FOCUS_DOWN,
    )

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "accessibilityRole" to roles,
        "accessibilityAction" to actions,
        "accessibilityRangeType" to rangeTypes,
        "accessibilitySelectionMode" to selectionModes,
        "accessibilitySortDirection" to sortDirections,
        "accessibilityMovementGranularity" to granularities,
        "accessibilityScrollDirection" to directions,
    )

    // Whether this system has CollectionItemInfo's sort direction (SDK_INT_FULL only exists from
    // Android 16)
    private val hasSortDirection: Boolean =
        Build.VERSION.SDK_INT >= 36 && Build.VERSION.SDK_INT_FULL >= 3600001

    // ---- What JS set, kept per view ----

    // One entry of the action list: a standard action or a custom one, with its label; or a standard
    // action the system adds, taken away (remove)
    private class Entry(val action: AccessibilityAction?, val custom: String?, val label: String?,
                        val remove: Boolean = false)

    // A range as JS wrote it: null min / max is no limit; an indeterminate one has no values
    private class Range(val type: Int, val min: Float?, val max: Float?, val current: Float?)

    // A collection as JS wrote it: null counts are not known (CollectionInfo.UNDEFINED)
    private class Collection(val rowCount: Int?, val columnCount: Int?, val hierarchical: Boolean,
                             val selectionMode: Int, val itemCount: Int?, val importantItemCount: Int?)

    // An item of a collection as JS wrote it
    private class Item(val rowIndex: Int, val rowSpan: Int, val columnIndex: Int, val columnSpan: Int,
                       val rowTitle: String?, val columnTitle: String?, val sortDirection: Int?)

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
        var roleDescription: String? = null
        var range: Range? = null
        // null: leave it as the view has it; EXPANDED_STATE_* (Android 16 and later)
        var expanded: Int? = null
        var collection: Collection? = null
        var item: Item? = null
        // Sends "selected" a moment after the range changes, as ProgressBar does
        var rangeSender: Runnable? = null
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
            state.roleDescription?.let { AccessibilityNodeInfoCompat.wrap(info).roleDescription = it }
            state.range?.let { info.rangeInfo = rangeInfo(it) }
            state.expanded?.let { if (Build.VERSION.SDK_INT >= 36) info.expandedState = it }
            state.collection?.let { info.collectionInfo = collectionInfo(it) }
            state.item?.let { info.collectionItemInfo = collectionItemInfo(host, it) }
            for (e in entries) {
                if (e.remove) {
                    info.removeAction(e.action)
                    continue
                }
                val id = e.action?.id ?: customId(e.custom!!)
                // A label replaces how a standard action is announced; adding an action with an
                // id that is already there replaces it
                info.addAction(if (e.action != null && e.label == null) e.action else AccessibilityAction(id, e.label))
            }
            removeFlags(info)
            // TEMP PROBE (removed before commit)
            android.util.Log.i("NacreA11yProbe", buildString {
                append(host.contentDescription)
                append(" roleDesc=").append(AccessibilityNodeInfoCompat.wrap(info).roleDescription)
                info.rangeInfo?.let { append(" range=").append(it.type).append(',').append(it.min).append(',').append(it.max).append(',').append(it.current) }
                if (Build.VERSION.SDK_INT >= 36) append(" expanded=").append(info.expandedState)
                info.collectionInfo?.let { append(" coll=").append(it.rowCount).append(',').append(it.columnCount).append(',').append(it.isHierarchical).append(',').append(it.selectionMode) }
                info.collectionItemInfo?.let { append(" item=").append(it.rowIndex).append(',').append(it.rowSpan).append(',').append(it.columnIndex).append(',').append(it.columnSpan).append(',').append(it.isSelected) }
                append(" actions=").append(info.actionList.joinToString("|") { Integer.toHexString(it.id) })
                append(" clickable=").append(info.isClickable).append(" longClickable=").append(info.isLongClickable)
            })
        }

        // The screen reader also goes by the flags that come with click, long click, context click
        // and scrolling: taking the action away takes the flag away too. Scrolling goes when the
        // last of the scroll actions has been taken away
        private fun removeFlags(info: AccessibilityNodeInfo) {
            var scrollRemoved = false
            for (e in entries) {
                val id = e.action?.id ?: continue
                if (!e.remove) continue
                when (id) {
                    AccessibilityAction.ACTION_CLICK.id -> info.isClickable = false
                    AccessibilityAction.ACTION_LONG_CLICK.id -> info.isLongClickable = false
                    AccessibilityAction.ACTION_CONTEXT_CLICK.id -> info.isContextClickable = false
                    in scrollIds -> scrollRemoved = true
                }
            }
            if (scrollRemoved && info.actionList.none { it.id in scrollIds }) info.isScrollable = false
        }

        override fun onInitializeAccessibilityEvent(host: View, event: AccessibilityEvent) {
            if (inner != null) inner.onInitializeAccessibilityEvent(host, event)
            else super.onInitializeAccessibilityEvent(host, event)
            role?.let { event.className = it }
            checked?.let { event.isChecked = it == CHECKED_TRUE }
            // As ProgressBar: how many steps the range has and which one it is on
            val range = state.range
            if (range?.min != null && range.max != null && range.current != null) {
                event.itemCount = (range.max - range.min).roundToInt()
                event.currentItemIndex = (range.current - range.min).roundToInt()
            }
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
                if (wantsAction) emitAction(host, null, custom, null)
                return true
            }
            if (wantsAction) {
                val name = actions.names.firstOrNull { actionOf(it).id == action }
                if (name != null && emitAction(host, name, null, argumentsOf(host, name, args))) return true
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
    private fun emitAction(view: View, action: String?, custom: String?, arguments: JSONObject?): Boolean {
        val json = JSONObject()
        if (action != null) json.put("action", action) else json.put("custom", custom)
        if (arguments != null) json.put("arguments", arguments)
        return host.emitter.jsonNow(view, "accessibilityaction", json.toString(), "AccessibilityActionEvent", action != null)
    }

    private fun actionOf(name: String): AccessibilityAction = actions.forArgument("accessibilityAction", name)

    // The actions that scroll: a node with none of them left is not scrollable
    private val scrollIds: Set<Int> = listOf(
        "scrollForward", "scrollBackward", "scrollUp", "scrollDown", "scrollLeft", "scrollRight",
        "pageUp", "pageDown", "pageLeft", "pageRight", "scrollToPosition", "scrollInDirection",
    ).filter { it in actions.names }.map { actionOf(it).id }.toSet()

    // ---- The arguments of the actions that take them ----
    //
    // JS has already checked them (required members, types, ranges); here they only go into the
    // Bundle the view reads (bundleOf) and come back out of the Bundle the screen reader sent
    // (argumentsOf). Lengths are dp in JS and pixels in the Bundle

    private fun density(view: View): Double = view.resources.displayMetrics.density.toString().toDouble()

    // The scroll amount (Android 15): views of the system read the framework's key, AndroidX ones
    // (RecyclerView) the AndroidX key; both are given, and either is read
    private val scrollAmountKeys = listOf(
        AccessibilityNodeInfo.ACTION_ARGUMENT_SCROLL_AMOUNT_FLOAT,
        AccessibilityNodeInfoCompat.ACTION_ARGUMENT_SCROLL_AMOUNT_FLOAT,
    )
    private val scrollAmountActions =
        setOf("scrollForward", "scrollBackward", "scrollUp", "scrollDown", "scrollLeft", "scrollRight")

    private fun bundleOf(view: View, name: String, args: JSONObject): Bundle? {
        val b = Bundle()
        fun has(key: String) = args.has(key) && !args.isNull(key)
        when (name) {
            "setText" -> b.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, args.getString("text"))
            "setSelection" -> if (has("start")) {
                b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_START_INT, args.getInt("start"))
                b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_END_INT, args.getInt("end"))
            }
            "setProgress" -> b.putFloat(AccessibilityNodeInfo.ACTION_ARGUMENT_PROGRESS_VALUE, args.getDouble("value").toFloat())
            "scrollToPosition" -> {
                b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_ROW_INT, args.getInt("row"))
                if (has("column")) b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_COLUMN_INT, args.getInt("column"))
            }
            "moveWindow" -> {
                val d = density(view)
                b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_MOVE_WINDOW_X, (args.getDouble("x") * d).roundToInt())
                b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_MOVE_WINDOW_Y, (args.getDouble("y") * d).roundToInt())
            }
            "nextAtMovementGranularity", "previousAtMovementGranularity" -> {
                b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_MOVEMENT_GRANULARITY_INT,
                         granularities.forArgument("arguments.granularity", args.getString("granularity")))
                b.putBoolean(AccessibilityNodeInfo.ACTION_ARGUMENT_EXTEND_SELECTION_BOOLEAN, args.optBoolean("extendSelection"))
            }
            "nextHtmlElement", "previousHtmlElement" ->
                b.putString(AccessibilityNodeInfo.ACTION_ARGUMENT_HTML_ELEMENT_STRING, args.getString("element"))
            "scrollInDirection" -> b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_DIRECTION_INT,
                                            directions.forArgument("arguments.direction", args.getString("direction")))
            "pressAndHold" -> if (has("duration")) {
                b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_PRESS_AND_HOLD_DURATION_MILLIS_INT, args.getInt("duration"))
            }
            in scrollAmountActions -> if (Build.VERSION.SDK_INT >= 35 && has("amount")) {
                for (key in scrollAmountKeys) b.putFloat(key, args.getDouble("amount").toFloat())
            }
        }
        return if (b.isEmpty) null else b
    }

    // The event's arguments: an object for the actions that take them (a member the Bundle does not
    // have is null), null for the others
    private fun argumentsOf(view: View, name: String, args: Bundle?): JSONObject? {
        val b = args ?: Bundle.EMPTY
        fun int(key: String): Any = if (b.containsKey(key)) b.getInt(key) else JSONObject.NULL
        fun float(key: String): Any {
            if (!b.containsKey(key)) return JSONObject.NULL
            val v = b.getFloat(key).toDouble()
            return if (v.isFinite()) v else JSONObject.NULL
        }
        return when (name) {
            "setText" -> JSONObject().put("text", b.getCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE)?.toString() ?: "")
            "setSelection" -> {
                val start = b.getInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_START_INT, -1)
                val end = b.getInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_END_INT, -1)
                JSONObject().put("start", if (start >= 0) start else JSONObject.NULL)
                    .put("end", if (end >= 0) end else JSONObject.NULL)
            }
            "setProgress" -> JSONObject().put("value", float(AccessibilityNodeInfo.ACTION_ARGUMENT_PROGRESS_VALUE))
            "scrollToPosition" -> JSONObject().put("row", int(AccessibilityNodeInfo.ACTION_ARGUMENT_ROW_INT))
                .put("column", int(AccessibilityNodeInfo.ACTION_ARGUMENT_COLUMN_INT))
            "moveWindow" -> {
                val d = density(view)
                fun dp(key: String): Any = if (b.containsKey(key)) b.getInt(key) / d else JSONObject.NULL
                JSONObject().put("x", dp(AccessibilityNodeInfo.ACTION_ARGUMENT_MOVE_WINDOW_X))
                    .put("y", dp(AccessibilityNodeInfo.ACTION_ARGUMENT_MOVE_WINDOW_Y))
            }
            "nextAtMovementGranularity", "previousAtMovementGranularity" -> JSONObject()
                .put("granularity", granularities.name(b.getInt(AccessibilityNodeInfo.ACTION_ARGUMENT_MOVEMENT_GRANULARITY_INT))
                    ?: JSONObject.NULL)
                .put("extendSelection", b.getBoolean(AccessibilityNodeInfo.ACTION_ARGUMENT_EXTEND_SELECTION_BOOLEAN))
            "nextHtmlElement", "previousHtmlElement" ->
                JSONObject().put("element", b.getString(AccessibilityNodeInfo.ACTION_ARGUMENT_HTML_ELEMENT_STRING) ?: JSONObject.NULL)
            "scrollInDirection" -> JSONObject()
                .put("direction", directions.name(b.getInt(AccessibilityNodeInfo.ACTION_ARGUMENT_DIRECTION_INT)) ?: JSONObject.NULL)
            "pressAndHold" -> JSONObject().put("duration", int(AccessibilityNodeInfo.ACTION_ARGUMENT_PRESS_AND_HOLD_DURATION_MILLIS_INT))
            in scrollAmountActions -> if (Build.VERSION.SDK_INT < 35) null else JSONObject().put("amount",
                scrollAmountKeys.firstOrNull { b.containsKey(it) }?.let(::float) ?: JSONObject.NULL)
            else -> null
        }
    }

    // ---- What goes on the node ----

    private fun rangeInfo(r: Range): RangeInfo =
        if (Build.VERSION.SDK_INT >= 36 && r.type == RangeInfo.RANGE_TYPE_INDETERMINATE) RangeInfo.INDETERMINATE
        else RangeInfo(r.type, r.min ?: Float.NEGATIVE_INFINITY, r.max ?: Float.POSITIVE_INFINITY, r.current ?: 0f)

    private fun collectionInfo(c: Collection): CollectionInfo {
        val rows = c.rowCount ?: CollectionInfo.UNDEFINED
        val columns = c.columnCount ?: CollectionInfo.UNDEFINED
        if (Build.VERSION.SDK_INT < 35) return CollectionInfo(rows, columns, c.hierarchical, c.selectionMode)
        return CollectionInfo.Builder()
            .setRowCount(rows)
            .setColumnCount(columns)
            .setHierarchical(c.hierarchical)
            .setSelectionMode(c.selectionMode)
            .setItemCount(c.itemCount ?: CollectionInfo.UNDEFINED)
            .setImportantForAccessibilityItemCount(c.importantItemCount ?: CollectionInfo.UNDEFINED)
            .build()
    }

    // Whether the item is selected and a heading come from the view itself
    private fun collectionItemInfo(view: View, i: Item): CollectionItemInfo {
        if (Build.VERSION.SDK_INT < 33) {
            return CollectionItemInfo(i.rowIndex, i.rowSpan, i.columnIndex, i.columnSpan, view.isAccessibilityHeading, view.isSelected)
        }
        val builder = CollectionItemInfo.Builder()
            .setRowIndex(i.rowIndex)
            .setRowSpan(i.rowSpan)
            .setColumnIndex(i.columnIndex)
            .setColumnSpan(i.columnSpan)
            .setRowTitle(i.rowTitle)
            .setColumnTitle(i.columnTitle)
            .setHeading(view.isAccessibilityHeading)
            .setSelected(view.isSelected)
        if (hasSortDirection && i.sortDirection != null) setSortDirection(builder, i.sortDirection)
        return builder.build()
    }

    @SuppressLint("NewApi")  // only called where hasSortDirection is true (Android 16 QPR2)
    private fun setSortDirection(builder: CollectionItemInfo.Builder, direction: Int) {
        builder.setSortDirection(direction)
    }

    // A range changed while attached: "selected" a moment later, as ProgressBar sends when its
    // progress changes (several changes in a row send one). The sender is kept in the state, which
    // the WeakHashMap holds strongly, so it holds the view weakly: a strong one would keep the key
    // alive for good
    private fun scheduleRangeEvent(view: View, state: State) {
        val sender = state.rangeSender ?: WeakReference(view).let { ref ->
            Runnable { ref.get()?.sendAccessibilityEvent(AccessibilityEvent.TYPE_VIEW_SELECTED) }
        }.also { state.rangeSender = it }
        handler.removeCallbacks(sender)
        handler.postDelayed(sender, RANGE_EVENT_DELAY_MS)
    }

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
        val view = target as? View ?: return null
        return when (name) {
            "isAccessibilityFocused" -> view.isAccessibilityFocused.toString()
            // The system changes it too: a parent passes it down to its children
            "isSelected" -> view.isSelected.toString()
            else -> null
        }
    }

    // ---- Which members this system has ----

    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? {
        if (className != "@accessibilityDelegate") return null
        return when (name) {
            "hasSortDirection" -> hasSortDirection.toString()
            else -> null
        }
    }

    // ---- Writing (JS has already checked names and shapes; this side only validates) ----

    private val delegateStates = setOf(
        "accessibilityRole", "accessibilityChecked", "accessibilityActions", "accessibilityRoleDescription",
        "accessibilityRangeInfo", "accessibilityExpanded", "accessibilityCollectionInfo",
        "accessibilityCollectionItemInfo",
    )

    override fun write(target: Any, name: String, value: Any?): Boolean {
        val view = target as? View ?: return false
        if (name == "isSelected") {
            // View has a setter: no delegate. It also passes it down to the children, and sends
            // "selected" or "state changed" itself
            view.isSelected = value as? Boolean ?: throw NacreTypeError("$name: expected a boolean")
            return true
        }
        if (name !in delegateStates) return false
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
                        "remove" -> {
                            if (label != null) throw NacreTypeError("$name[$i]: a removed action takes no label")
                            Entry(actions.forArgument("$name[$i].action", entryName), null, null, remove = true)
                        }
                        "custom" -> {
                            if (entryName.isEmpty() || label == null || (label as String).isEmpty()) {
                                throw NacreTypeError("$name[$i]: a custom action needs a name and a label")
                            }
                            Entry(null, entryName, label)
                        }
                        else -> throw NacreTypeError("$name[$i]: expected kind action, remove or custom")
                    }
                }
                changed(view)
            }
            "accessibilityRoleDescription" -> {
                d.roleDescription = when (value) {
                    null -> null
                    is String -> value
                    else -> throw NacreTypeError("$name: expected a string or null")
                }
                changed(view)
            }
            "accessibilityRangeInfo" -> {
                d.range = if (value == null) null else {
                    val parts = value as? List<*> ?: throw NacreTypeError("$name: expected [type, min, max, current]")
                    val type = rangeTypes.forArgument("$name.type", parts.getOrNull(0))
                    fun float(i: Int): Float? = when (val v = parts.getOrNull(i)) {
                        null -> null
                        is Double -> v.toFloat().takeIf { it.isFinite() } ?: throw NacreTypeError("$name: expected finite numbers")
                        else -> throw NacreTypeError("$name: expected numbers")
                    }
                    Range(type, float(1), float(2), float(3))
                }
                changed(view)
                if (view.isAttachedToWindow && d.range != null) scheduleRangeEvent(view, d)
            }
            "accessibilityExpanded" -> {
                if (Build.VERSION.SDK_INT < 36) throw NacreTypeError("$name needs Android 16 or later")
                d.expanded = when (value) {
                    null -> null
                    true -> AccessibilityNodeInfo.EXPANDED_STATE_FULL
                    false -> AccessibilityNodeInfo.EXPANDED_STATE_COLLAPSED
                    "partial" -> AccessibilityNodeInfo.EXPANDED_STATE_PARTIAL
                    else -> throw NacreTypeError("$name: expected true, false, \"partial\" or null")
                }
                changed(view, AccessibilityEvent.CONTENT_CHANGE_TYPE_EXPANDED)
            }
            "accessibilityCollectionInfo" -> {
                d.collection = if (value == null) null else {
                    val p = value as? List<*>
                        ?: throw NacreTypeError("$name: expected [rowCount, columnCount, isHierarchical, selectionMode, itemCount, importantForAccessibilityItemCount]")
                    Collection(
                        count(name, p.getOrNull(0)), count(name, p.getOrNull(1)),
                        p.getOrNull(2) as? Boolean ?: throw NacreTypeError("$name: isHierarchical must be a boolean"),
                        selectionModes.forArgument("$name.selectionMode", p.getOrNull(3)),
                        count(name, p.getOrNull(4)), count(name, p.getOrNull(5)),
                    )
                }
                changed(view)
            }
            "accessibilityCollectionItemInfo" -> {
                d.item = if (value == null) null else {
                    val p = value as? List<*>
                        ?: throw NacreTypeError("$name: expected [rowIndex, rowSpan, columnIndex, columnSpan, rowTitle, columnTitle, sortDirection]")
                    fun text(i: Int): String? = when (val v = p.getOrNull(i)) {
                        null -> null
                        is String -> v
                        else -> throw NacreTypeError("$name: titles must be strings")
                    }
                    Item(
                        count(name, p.getOrNull(0)) ?: 0, count(name, p.getOrNull(1)) ?: 1,
                        count(name, p.getOrNull(2)) ?: 0, count(name, p.getOrNull(3)) ?: 1,
                        text(4), text(5),
                        p.getOrNull(6)?.let { sortDirections.forArgument("$name.sortDirection", it) },
                    )
                }
                changed(view)
            }
        }
        return true
    }

    // A count or an index: null, or a whole number that is not negative
    private fun count(what: String, v: Any?): Int? = when (v) {
        null -> null
        is Double -> {
            if (!v.isFinite() || v != Math.floor(v) || v < 0 || v > Int.MAX_VALUE) {
                throw NacreTypeError("$what: expected whole numbers that are not negative")
            }
            v.toInt()
        }
        else -> throw NacreTypeError("$what: expected numbers")
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (name != "performAccessibilityAction") return null
        val view = target as? View ?: return null
        val actionName = args.getOrNull(0) as? String ?: throw NacreTypeError("$name: expected an action name")
        val action = actionOf(actionName)
        // The arguments come as JSON, already checked by JS
        val bundle = (args.getOrNull(1) as? String)?.let { bundleOf(view, actionName, JSONObject(it)) }
        return view.performAccessibilityAction(action.id, bundle).toString()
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
        // How long "selected" waits after the range changes: ProgressBar waits too, so a run of
        // changes (a finger dragging) sends one
        const val RANGE_EVENT_DELAY_MS = 200L
    }
}
