// The list group: RecyclerView, plus the layout managers and the add/remove/move animations
// attached to it. The JS side is in builtin/parts/40-list.js.
//
// Adapter is not bound: each native list gets an Adapter of the runtime's own (of the ListAdapter
// kind) when it is created, and its content is a snapshot passed by JS (two arrays: keys and
// viewTypes); each new snapshot is compared with the old one by DiffUtil, and the additions,
// removals and moves are handed to the system. Cells are created by JS: when the system needs a new
// kind of cell the internal event @createview is dispatched synchronously, and JS creates the cell
// and, within the same dispatch, calls @provide to hand back the cell's native view; when an item
// needs to be filled,
// @bindview is dispatched synchronously. When the recycled view pool drops a cell, @cellrelease is
//   sent (deferred to the next turn) and JS lets go of it.
//
// Layout managers and animations are pure state in JS: this side builds the native objects from
// what JS passes; when the same layout manager (same id) is passed again it is modified in place
// rather than rebuilt (rebuilding would lose the scroll position). Lengths have already been
// converted to pixels by JS.
package nacre.runtime

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import androidx.recyclerview.widget.DefaultItemAnimator
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.LinearSnapHelper
import androidx.recyclerview.widget.PagerSnapHelper
import androidx.recyclerview.widget.RecyclerView
import androidx.recyclerview.widget.SnapHelper
import androidx.recyclerview.widget.StaggeredGridLayoutManager
import java.lang.ref.WeakReference
import java.util.WeakHashMap

internal class ListDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(RecyclerView::class.java to "RecyclerView")

    // orientation uses ViewDomain's table (horizontal / vertical) to check names in JS; the values
    // are the same (0, 1)
    private val gapStrategies = EnumTable(
        "none" to StaggeredGridLayoutManager.GAP_HANDLING_NONE,
        "moveItemsBetweenSpans" to StaggeredGridLayoutManager.GAP_HANDLING_MOVE_ITEMS_BETWEEN_SPANS,
    )

    // Where it stops after release or fling. Named by effect: center is LinearSnapHelper, page is
    // PagerSnapHelper
    private val snaps = EnumTable("none" to SNAP_NONE, "center" to SNAP_CENTER, "page" to SNAP_PAGE)

    override val enums: Map<String, EnumTable<*>> = mapOf("gapStrategy" to gapStrategies, "snap" to snaps)

    private val main = Handler(Looper.getMainLooper())

    // Cell ids: one per system ViewHolder; JS uses them to match cell views
    private var nextHolder = 1

    // ---- Construction ----

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? {
        val context = objects.getOrNull(0) as? Context
            ?: throw NacreTypeError("new $className: argument 1 must be a Context")
        if (className != "RecyclerView") throw NacreTypeError("Illegal constructor: $className cannot be constructed")
        // No themed default style: view defaults are Android's unthemed constants
        val rv = RecyclerView(context, null, 0)
        val adapter = ItemsAdapter(rv)
        rv.adapter = adapter
        rv.setRecycledViewPool(Pool(rv))
        return rv
    }

    // ---- Reading ----

    override fun read(target: Any, name: String): String? {
        val rv = target as? RecyclerView ?: return null
        return when (name) {
            "scrollState" -> when (rv.scrollState) {
                RecyclerView.SCROLL_STATE_DRAGGING -> "\"dragging\""
                RecyclerView.SCROLL_STATE_SETTLING -> "\"settling\""
                else -> "\"idle\""
            }
            // Pixels; JS converts to dp
            "verticalScrollOffset" -> rv.computeVerticalScrollOffset().toString()
            "verticalScrollRange" -> rv.computeVerticalScrollRange().toString()
            "verticalScrollExtent" -> rv.computeVerticalScrollExtent().toString()
            "horizontalScrollOffset" -> rv.computeHorizontalScrollOffset().toString()
            "horizontalScrollRange" -> rv.computeHorizontalScrollRange().toString()
            "horizontalScrollExtent" -> rv.computeHorizontalScrollExtent().toString()
            "snapPosition" -> {
                val helper = rv.onFlingListener as? SnapHelper ?: return "null"
                val lm = rv.layoutManager ?: return "null"
                val view = helper.findSnapView(lm) ?: return "null"
                val position = lm.getPosition(view)
                if (position == RecyclerView.NO_POSITION) "null" else position.toString()
            }
            else -> null
        }
    }

    // ---- Writing ----

    override fun write(target: Any, name: String, value: Any?): Boolean {
        val rv = target as? RecyclerView ?: return false
        when (name) {
            "items" -> {
                val pair = value as? List<*> ?: throw NacreTypeError("items: expected [keys, viewTypes]")
                val keys = strings(pair.getOrNull(0), "items")
                val types = strings(pair.getOrNull(1), "items")
                if (keys.size != types.size) throw NacreTypeError("items: keys and viewTypes differ in length")
                adapterOf(rv).submit(keys, types)
            }
            "hasFixedSize" -> rv.setHasFixedSize(value as? Boolean ?: throw NacreTypeError("hasFixedSize must be a boolean"))
            "itemViewCacheSize" -> rv.setItemViewCacheSize(int(value, name))
            "snap" -> setSnap(rv, snaps.forProperty(name, value))
            else -> return false
        }
        return true
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        val rv = target as? RecyclerView ?: return null
        when (name) {
            "@provide" -> adapterOf(rv).provided = objects.getOrNull(0) as? View
            "@cellLayout" -> cellLayout(rv, objects.getOrNull(0) as? View
                ?: throw NacreTypeError("@cellLayout: argument 1 must be a View"), args.getOrNull(1) as? Map<*, *>)
            "@layoutManager" -> setLayoutManager(rv, args.getOrNull(0) as? Map<*, *>)
            "@itemAnimator" -> setItemAnimator(rv, args.getOrNull(0) as? Map<*, *>)
            "@lm" -> return layoutManagerValue(rv, args.getOrNull(0) as? String ?: "")
            "@rebind" -> adapterOf(rv).rebind(strings(args.getOrNull(0), "rebindItems"))
            "@positionOf" -> {
                val view = objects.getOrNull(0) as? View ?: return "null"
                val holder = adapterOf(rv).holders[view]?.get() ?: return "null"
                val position = holder.absoluteAdapterPosition
                return if (holder.owner === rv && position != RecyclerView.NO_POSITION) position.toString() else "null"
            }
            "@scrollToPosition" -> {
                val position = int(args.getOrNull(0), "position")
                val offset = (args.getOrNull(1) as? Double)?.toInt()
                when (val lm = rv.layoutManager) {
                    is LinearLayoutManager -> if (offset != null) lm.scrollToPositionWithOffset(position, offset) else lm.scrollToPosition(position)
                    is StaggeredGridLayoutManager -> if (offset != null) lm.scrollToPositionWithOffset(position, offset) else lm.scrollToPosition(position)
                    else -> rv.scrollToPosition(position)
                }
            }
            "smoothScrollToPosition" -> rv.smoothScrollToPosition(int(args.getOrNull(0), "position"))
            "scrollBy" -> rv.scrollBy(int(args.getOrNull(0), "dx"), int(args.getOrNull(1), "dy"))
            "smoothScrollBy" -> {
                val duration = (args.getOrNull(2) as? Double)?.toInt() ?: RecyclerView.UNDEFINED_DURATION
                rv.smoothScrollBy(int(args.getOrNull(0), "dx"), int(args.getOrNull(1), "dy"), null, duration)
            }
            "stopScroll" -> rv.stopScroll()
            else -> return null
        }
        return "null"
    }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        val rv = target as? RecyclerView ?: return NOT_MINE
        if (name != "@viewAt") return NOT_MINE
        val holder = rv.findViewHolderForAdapterPosition(int(args.getOrNull(0), "position")) as? Holder
        // An empty cell (no view given in createview) is a view the runtime filled in itself and is
        // not handed to JS
        return if (holder == null || holder.empty) null else holder.itemView
    }

    // ---- Events ----

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val rv = target as? RecyclerView ?: return false
        val listener = scrollListeners.getOrPut(rv) { ScrollRelay().also(rv::addOnScrollListener) }
        when (type) {
            "scroll" -> listener.scroll = on
            "scrollstatechange" -> listener.state = on
            else -> return false
        }
        return true
    }

    private val scrollListeners = WeakHashMap<RecyclerView, ScrollRelay>()

    // One per list, only sent when someone subscribed. scroll carries how far this scroll moved
    // (dp), deferred to the next turn
    private inner class ScrollRelay : RecyclerView.OnScrollListener() {
        var scroll = false
        var state = false

        override fun onScrolled(recyclerView: RecyclerView, dx: Int, dy: Int) {
            if (!scroll) return
            // Read fresh every time: the activity's density can change (configuration changes do
            // not recreate the activity). The Float is converted as written, so it matches JS's
            // density
            val d = recyclerView.resources.displayMetrics.density.toString().toDouble()
            host.emitter.json(recyclerView, "scroll", "{\"dx\":${dx / d},\"dy\":${dy / d}}", "RecyclerViewScrollEvent")
        }

        override fun onScrollStateChanged(recyclerView: RecyclerView, newState: Int) {
            if (state) host.emitter.plain(recyclerView, "scrollstatechange")
        }
    }

    // ---- Adapter: snapshot, creating cells, filling cells ----

    private class Holder(view: View, val id: Int, val empty: Boolean) : RecyclerView.ViewHolder(view) {
        // The list that created it (positionOf only recognizes its own cells)
        var owner: RecyclerView? = null
    }

    // The marker rebindItems hands to the system: changes carrying it are refilled in the existing
    // cell, without swapping the cell or cross-fading
    private object Rebind

    // A staggered grid's fullSpanViewTypes changed: have the system run every item through
    // onBindViewHolder to change the cells' LayoutParams
    private object FullSpanRefresh

    private fun adapterOf(rv: RecyclerView): ItemsAdapter =
        rv.adapter as? ItemsAdapter ?: throw NacreTypeError("RecyclerView: the runtime's adapter is missing")

    private inner class ItemsAdapter(private val rv: RecyclerView) : RecyclerView.Adapter<RecyclerView.ViewHolder>() {
        private var keys: List<String> = emptyList()
        private var types: IntArray = IntArray(0)
        private val typeIds = HashMap<String, Int>()
        private val typeNames = ArrayList<String>()

        // Passed while the system is laying out (items written in bindview, rebindItems): handed to
        // the system after this layout pass finishes
        private var pendingItems: Pair<List<String>, List<String>>? = null
        private val pendingRebinds = ArrayList<String>()
        private var flushPosted = false

        // The cell JS handed back during the @createview dispatch
        var provided: View? = null

        // cell view -> the system's cell. Keys are weak references: when the system drops the cell
        // and JS lets go too, the entry goes away. Values are weak references too: a ViewHolder
        // holds its view, so with strong values the keys could never be released
        val holders = WeakHashMap<View, WeakReference<Holder>>()

        override fun getItemCount(): Int = keys.size
        override fun getItemViewType(position: Int): Int = types[position]

        private fun typeId(name: String): Int = typeIds.getOrPut(name) { typeNames.add(name); typeNames.size - 1 }

        // The viewType name of an item (asked during layout: how many spans in a grid, whether it
        // spans the staggered grid)
        fun typeNameAt(position: Int): String = types.getOrNull(position)?.let { typeNames[it] } ?: "default"

        fun submit(newKeys: List<String>, newTypes: List<String>) {
            if (rv.isComputingLayout) {
                pendingItems = newKeys to newTypes
                postFlush()
                return
            }
            pendingItems = null
            val oldKeys = keys
            val oldTypes = types
            val nextTypes = IntArray(newTypes.size) { typeId(newTypes[it]) }
            val diff = DiffUtil.calculateDiff(object : DiffUtil.Callback() {
                override fun getOldListSize() = oldKeys.size
                override fun getNewListSize() = newKeys.size
                override fun areItemsTheSame(o: Int, n: Int) = oldKeys[o] == newKeys[n]
                // Only JS knows the contents: same id and same type count as unchanged (use
                // rebindItems when they change)
                override fun areContentsTheSame(o: Int, n: Int) = oldTypes[o] == nextTypes[n]
            }, true)
            keys = newKeys
            types = nextTypes
            diff.dispatchUpdatesTo(this)
        }

        fun rebind(which: List<String>) {
            if (rv.isComputingLayout || pendingItems != null) {
                pendingRebinds.addAll(which)
                postFlush()
                return
            }
            val index = HashMap<String, Int>(keys.size * 2)
            keys.forEachIndexed { i, k -> index[k] = i }
            for (k in which) index[k]?.let { notifyItemChanged(it, Rebind) }
        }

        private fun postFlush() {
            if (flushPosted) return
            flushPosted = true
            main.post {
                flushPosted = false
                pendingItems?.let { (k, t) -> submit(k, t) }
                if (pendingItems == null && pendingRebinds.isNotEmpty()) {
                    val which = ArrayList(pendingRebinds)
                    pendingRebinds.clear()
                    rebind(which)
                }
            }
        }

        override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): RecyclerView.ViewHolder {
            val id = nextHolder++
            provided = null
            host.emitter.jsonNow(rv, CREATE, "{\"detail\":{\"holder\":$id,\"viewType\":${quote(typeNames[viewType])}}}",
                                 "CustomEvent", false)
            val view = provided
            provided = null
            val holder = if (view != null && view.parent == null) {
                Holder(view, id, false)
            } else {
                // No view given: fill in an empty one; this item is empty (JS logged a warning)
                Holder(View(parent.context).apply { layoutParams = RecyclerView.LayoutParams(0, 0) }, id, true)
            }
            holder.owner = rv
            holders[holder.itemView] = WeakReference(holder)
            return holder
        }

        override fun onBindViewHolder(holder: RecyclerView.ViewHolder, position: Int) =
            onBindViewHolder(holder, position, mutableListOf())

        override fun onBindViewHolder(holder: RecyclerView.ViewHolder, position: Int, payloads: MutableList<Any>) {
            val h = holder as Holder
            fitFullSpan(rv, h, typeNameAt(position))
            // Only the staggered grid's fullSpanViewTypes changed: fixing the LayoutParams above is
            // enough; JS does not need to refill
            if (payloads.isNotEmpty() && payloads.all { it === FullSpanRefresh }) return
            if (h.empty) return
            host.emitter.jsonNow(rv, BIND, "{\"detail\":{\"holder\":${h.id},\"position\":$position," +
                "\"key\":${quote(keys[position])},\"viewType\":${quote(typeNames[types[position]])}}}", "CustomEvent", false)
        }

        // The cell has transient state such as an animation; the system cannot put it back in the
        // recycled view pool and has to drop it
        override fun onFailedToRecycleView(holder: RecyclerView.ViewHolder): Boolean {
            released(rv, holder)
            return false
        }
    }

    // The recycled view pool is full and the system drops the extra cells: tell JS to let go
    // (deferred to the next turn)
    private inner class Pool(private val rv: RecyclerView) : RecyclerView.RecycledViewPool() {
        override fun putRecycledView(scrap: RecyclerView.ViewHolder) {
            val type = scrap.itemViewType
            val before = getRecycledViewCount(type)
            super.putRecycledView(scrap)
            if (getRecycledViewCount(type) == before) released(rv, scrap)
        }
    }

    private fun released(rv: RecyclerView, holder: RecyclerView.ViewHolder) {
        val h = holder as? Holder ?: return
        if (h.empty) return
        host.emitter.json(rv, RELEASE, "{\"detail\":{\"holder\":${h.id}}}", "CustomEvent")
    }

    // ---- view.layout of a cell ----

    // A system cell's LayoutParams record its ViewHolder, so they cannot be replaced, only modified
    // in place. One not yet handed to the system (in createview) first gets a RecyclerView one,
    // which the system converts to the kind its layout manager wants when it takes it (width,
    // height and margins are carried over as they are)
    private fun cellLayout(rv: RecyclerView, cell: View, spec: Map<*, *>?) {
        val defaults = rv.layoutManager?.generateDefaultLayoutParams()
        val width = size(spec?.get("width")) ?: defaults?.width ?: ViewGroup.LayoutParams.WRAP_CONTENT
        val height = size(spec?.get("height")) ?: defaults?.height ?: ViewGroup.LayoutParams.WRAP_CONTENT
        val margin = (spec?.get("margin") as? List<*>)?.map { (it as? Double)?.toInt() ?: 0 } ?: listOf(0, 0, 0, 0)
        val params = cell.layoutParams as? RecyclerView.LayoutParams ?: RecyclerView.LayoutParams(width, height)
        params.width = width
        params.height = height
        params.marginStart = margin.getOrElse(0) { 0 }
        params.topMargin = margin.getOrElse(1) { 0 }
        params.marginEnd = margin.getOrElse(2) { 0 }
        params.bottomMargin = margin.getOrElse(3) { 0 }
        cell.layoutParams = params
    }

    private fun size(value: Any?): Int? = when (value) {
        is Double -> value.toInt()
        "matchParent" -> ViewGroup.LayoutParams.MATCH_PARENT
        "wrapContent" -> ViewGroup.LayoutParams.WRAP_CONTENT
        else -> null
    }

    // ---- Layout managers ----

    // native layout manager -> id on the JS side
    private val layoutManagerTokens = WeakHashMap<RecyclerView.LayoutManager, Int>()

    private fun setLayoutManager(rv: RecyclerView, spec: Map<*, *>?) {
        if (spec == null) {
            rv.layoutManager = null
            return
        }
        val kind = spec["kind"] as? String ?: throw NacreTypeError("layoutManager: missing kind")
        val token = int(spec["token"], "token")
        val vertical = spec["orientation"] != "horizontal"
        val orientation = if (vertical) RecyclerView.VERTICAL else RecyclerView.HORIZONTAL
        val reverse = spec["reverseLayout"] == true
        val current = rv.layoutManager
        val same = current != null && layoutManagerTokens[current] == token
        when (kind) {
            "linear", "grid" -> {
                val lm = if (same && current is LinearLayoutManager) {
                    current
                } else if (kind == "grid") {
                    GridLayoutManager(rv.context, int(spec["spanCount"], "spanCount"), orientation, reverse)
                } else {
                    LinearLayoutManager(rv.context, orientation, reverse)
                }
                lm.orientation = orientation
                lm.reverseLayout = reverse
                lm.stackFromEnd = spec["stackFromEnd"] == true
                lm.initialPrefetchItemCount = int(spec["initialPrefetchItemCount"], "initialPrefetchItemCount")
                lm.recycleChildrenOnDetach = spec["recycleChildrenOnDetach"] == true
                lm.isSmoothScrollbarEnabled = spec["smoothScrollbarEnabled"] == true
                if (lm is GridLayoutManager) {
                    lm.spanCount = int(spec["spanCount"], "spanCount")
                    val sizes = (spec["spanSizes"] as? Map<*, *>)?.entries?.associate { (k, v) -> k.toString() to int(v, "spanSizes") }
                        ?: emptyMap()
                    val lookup = lm.spanSizeLookup as? TypeSpanSizes ?: TypeSpanSizes(rv, lm).also { lm.spanSizeLookup = it }
                    if (lookup.sizes != sizes) {
                        lookup.sizes = sizes
                        lookup.invalidateSpanIndexCache()
                        lm.requestLayout()
                    }
                }
                install(rv, lm, token)
            }
            "staggered" -> {
                val spanCount = int(spec["spanCount"], "spanCount")
                val lm = if (same && current is StaggeredGridLayoutManager) current
                         else StaggeredGridLayoutManager(spanCount, orientation)
                lm.spanCount = spanCount
                lm.orientation = orientation
                lm.reverseLayout = reverse
                lm.gapStrategy = gapStrategies.forArgument("gapStrategy", spec["gapStrategy"])
                val full = strings(spec["fullSpanViewTypes"] ?: emptyList<String>(), "fullSpanViewTypes").toSet()
                val changed = fullSpans[lm] != full
                fullSpans[lm] = full
                install(rv, lm, token)
                // Newly built layout managers need nothing: when the layout manager is replaced,
                // the system runs every item through onBindViewHolder again
                if (same && changed) refreshFullSpans(rv, lm)
            }
            else -> throw NacreTypeError("layoutManager: unknown kind $kind")
        }
    }

    // How many spans each kind of cell takes in a grid (Java's SpanSizeLookup). Values larger than
    // spanCount count as a full row (Java would throw)
    private inner class TypeSpanSizes(private val rv: RecyclerView, private val lm: GridLayoutManager) :
        GridLayoutManager.SpanSizeLookup() {
        var sizes: Map<String, Int> = emptyMap()
        override fun getSpanSize(position: Int): Int =
            (sizes[adapterOf(rv).typeNameAt(position)] ?: 1).coerceIn(1, lm.spanCount)
    }

    // staggered grid -> the kinds that span all columns. The values do not reference the keys, so
    // the keys can be released
    private val fullSpans = WeakHashMap<StaggeredGridLayoutManager, Set<String>>()

    // The staggered grid lays out by the cell's LayoutParams.isFullSpan, and needs to read it
    // before the system hands it the cell. The step where the system replaces LayoutParams comes
    // after onBindViewHolder, so in onBindViewHolder they are first replaced with the staggered
    // grid kind and isFullSpan is set: the replaced LayoutParams do not have a ViewHolder yet, and
    // the system records it next
    private fun fitFullSpan(rv: RecyclerView, holder: Holder, viewType: String) {
        val lm = rv.layoutManager as? StaggeredGridLayoutManager ?: return
        val view = holder.itemView
        val current = view.layoutParams
        val full = viewType in (fullSpans[lm] ?: emptySet())
        val params = current as? StaggeredGridLayoutManager.LayoutParams
            ?: lm.generateLayoutParams(current ?: lm.generateDefaultLayoutParams()) as StaggeredGridLayoutManager.LayoutParams
        if (params === current && params.isFullSpan == full) return
        params.isFullSpan = full
        if (params === current) view.requestLayout() else view.layoutParams = params
    }

    private fun refreshFullSpans(rv: RecyclerView, lm: StaggeredGridLayoutManager) {
        if (rv.isComputingLayout) {
            main.post { refreshFullSpans(rv, lm) }
            return
        }
        val adapter = adapterOf(rv)
        adapter.notifyItemRangeChanged(0, adapter.itemCount, FullSpanRefresh)
        lm.invalidateSpanAssignments()
    }

    // ---- How it stops ----

    // The SnapHelper currently installed is the list's onFlingListener (Java's attachToRecyclerView
    // installs it there); it is not recorded separately
    private fun setSnap(rv: RecyclerView, mode: Int) {
        val current = rv.onFlingListener as? SnapHelper
        val currentMode = when (current) {
            is PagerSnapHelper -> SNAP_PAGE
            is LinearSnapHelper -> SNAP_CENTER
            else -> SNAP_NONE
        }
        if (currentMode == mode) return
        current?.attachToRecyclerView(null)
        when (mode) {
            SNAP_CENTER -> LinearSnapHelper().attachToRecyclerView(rv)
            SNAP_PAGE -> PagerSnapHelper().attachToRecyclerView(rv)
        }
    }

    private fun install(rv: RecyclerView, lm: RecyclerView.LayoutManager, token: Int) {
        layoutManagerTokens[lm] = token
        if (rv.layoutManager !== lm) rv.layoutManager = lm
    }

    // Layout values: a missing position (-1 in Java) becomes null
    private fun layoutManagerValue(rv: RecyclerView, name: String): String {
        val position = { p: Int -> if (p == RecyclerView.NO_POSITION) "null" else p.toString() }
        val positions = { a: IntArray -> a.joinToString(",", "[", "]") { position(it) } }
        return when (val lm = rv.layoutManager) {
            is LinearLayoutManager -> when (name) {
                "firstVisibleItemPosition" -> position(lm.findFirstVisibleItemPosition())
                "lastVisibleItemPosition" -> position(lm.findLastVisibleItemPosition())
                "firstCompletelyVisibleItemPosition" -> position(lm.findFirstCompletelyVisibleItemPosition())
                "lastCompletelyVisibleItemPosition" -> position(lm.findLastCompletelyVisibleItemPosition())
                else -> "null"
            }
            is StaggeredGridLayoutManager -> when (name) {
                "firstVisibleItemPositions" -> positions(lm.findFirstVisibleItemPositions(null))
                "lastVisibleItemPositions" -> positions(lm.findLastVisibleItemPositions(null))
                "firstCompletelyVisibleItemPositions" -> positions(lm.findFirstCompletelyVisibleItemPositions(null))
                "lastCompletelyVisibleItemPositions" -> positions(lm.findLastCompletelyVisibleItemPositions(null))
                "invalidateSpanAssignments" -> { lm.invalidateSpanAssignments(); "null" }
                else -> "null"
            }
            else -> "null"
        }
    }

    // ---- Add/remove/move animations ----

    private fun setItemAnimator(rv: RecyclerView, spec: Map<*, *>?) {
        if (spec == null) {
            rv.itemAnimator = null
            return
        }
        val animator = rv.itemAnimator as? DefaultItemAnimator ?: DefaultItemAnimator().also { rv.itemAnimator = it }
        animator.addDuration = long(spec["addDuration"], "addDuration")
        animator.removeDuration = long(spec["removeDuration"], "removeDuration")
        animator.moveDuration = long(spec["moveDuration"], "moveDuration")
        animator.changeDuration = long(spec["changeDuration"], "changeDuration")
        animator.supportsChangeAnimations = spec["supportsChangeAnimations"] == true
    }

    // ---- Value conversion (JS has already converted types per Web IDL; this side only validates)
    // ----

    private fun int(v: Any?, what: String): Int =
        (v as? Double)?.toInt() ?: throw NacreTypeError("$what must be a number")

    private fun long(v: Any?, what: String): Long =
        (v as? Double)?.let { Math.round(it) } ?: throw NacreTypeError("$what must be a number")

    private fun strings(v: Any?, what: String): List<String> =
        (v as? List<*>)?.map { it as? String ?: throw NacreTypeError("$what: expected strings") }
            ?: throw NacreTypeError("$what: expected a list")

    private fun quote(s: String): String {
        val b = StringBuilder(s.length + 2).append('"')
        for (c in s) {
            when {
                c == '"' -> b.append("\\\"")
                c == '\\' -> b.append("\\\\")
                c < ' ' -> b.append(String.format("\\u%04x", c.code))
                else -> b.append(c)
            }
        }
        return b.append('"').toString()
    }

    private companion object {
        const val CREATE = "@createview"
        const val BIND = "@bindview"
        const val RELEASE = "@cellrelease"
        const val SNAP_NONE = 0
        const val SNAP_CENTER = 1
        const val SNAP_PAGE = 2
    }
}
