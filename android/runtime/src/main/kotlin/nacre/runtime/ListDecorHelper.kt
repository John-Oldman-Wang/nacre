// RecyclerView ItemDecoration support: item offsets (global and per viewType) and declarative solid
// dividers painted natively in onDraw / onDrawOver. Lengths arrive already converted to pixels
// by JS; colors arrive as ARGB integers.
package nacre.runtime

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.view.View
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import androidx.recyclerview.widget.StaggeredGridLayoutManager
import java.util.WeakHashMap

internal class ListDecorHelper(private val domain: ListDomain) {

    private class Offsets(val left: Int, val top: Int, val right: Int, val bottom: Int)

    private class Divider(
        val color: Int,
        val thickness: Int,
        val orientation: Int,
        val insetStart: Int,
        val insetEnd: Int,
        val showBeforeFirst: Boolean,
        val showAfterLast: Boolean,
        val drawOver: Boolean,
        val viewTypes: Set<String>?,
    )

    private class Spec(
        val token: Int,
        val offsets: Offsets,
        val offsetsByViewType: Map<String, Offsets>,
        val divider: Divider?,
    )

    private data class Edges(val left: Boolean, val top: Boolean, val right: Boolean, val bottom: Boolean)

    private val installed = WeakHashMap<RecyclerView, MutableList<NacreItemDecoration>>()

    fun setDecorations(rv: RecyclerView, specs: List<*>?) {
        val current = installed.getOrPut(rv) { ArrayList() }
        if (specs.isNullOrEmpty()) {
            if (current.isEmpty()) return
            for (d in current) rv.removeItemDecoration(d)
            current.clear()
            rv.invalidateItemDecorations()
            return
        }
        val parsed = specs.map { parseSpec(it as? Map<*, *> ?: throw NacreTypeError("@decorations: expected objects")) }
        val sameTokens = current.size == parsed.size && current.indices.all { current[it].spec.token == parsed[it].token }
        if (sameTokens) {
            for (i in current.indices) current[i].spec = parsed[i]
            rv.invalidateItemDecorations()
            return
        }
        for (d in current) rv.removeItemDecoration(d)
        current.clear()
        for (spec in parsed) {
            val d = NacreItemDecoration(spec)
            current.add(d)
            rv.addItemDecoration(d)
        }
    }

    private fun parseSpec(map: Map<*, *>): Spec {
        val token = domain.intArg(map["token"], "token")
        val offsets = parseOffsets(map["offsets"] as? Map<*, *>)
        val byTypeRaw = map["offsetsByViewType"] as? Map<*, *>
        val byType = if (byTypeRaw == null || byTypeRaw.isEmpty()) {
            emptyMap()
        } else {
            HashMap<String, Offsets>(byTypeRaw.size).apply {
                for ((k, v) in byTypeRaw) {
                    put(k.toString(), parseOffsets(v as? Map<*, *>))
                }
            }
        }
        val divRaw = map["divider"] as? Map<*, *>
        val divider = divRaw?.let { parseDivider(it) }
        return Spec(token, offsets, byType, divider)
    }

    private fun parseOffsets(map: Map<*, *>?): Offsets {
        if (map == null) return ZERO_OFFSETS
        return Offsets(
            left = domain.intArg(map["left"], "offsets.left"),
            top = domain.intArg(map["top"], "offsets.top"),
            right = domain.intArg(map["right"], "offsets.right"),
            bottom = domain.intArg(map["bottom"], "offsets.bottom"),
        )
    }

    private fun parseDivider(map: Map<*, *>): Divider = Divider(
        color = domain.colorArg(map["color"], "divider.color"),
        thickness = domain.intArg(map["thickness"], "divider.thickness"),
        orientation = domain.dividerOrientationArg(map["orientation"]),
        insetStart = domain.intArg(map["insetStart"], "divider.insetStart"),
        insetEnd = domain.intArg(map["insetEnd"], "divider.insetEnd"),
        showBeforeFirst = map["showBeforeFirst"] == true,
        showAfterLast = map["showAfterLast"] == true,
        drawOver = map["drawOver"] == true,
        viewTypes = (map["viewTypes"] as? List<*>)?.map { it.toString() }?.toSet(),
    )

    private inner class NacreItemDecoration(var spec: Spec) : RecyclerView.ItemDecoration() {
        private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
        private val bounds = Rect()

        override fun getItemOffsets(outRect: Rect, view: View, parent: RecyclerView, state: RecyclerView.State) {
            val pos = parent.getChildAdapterPosition(view)
            if (pos == RecyclerView.NO_POSITION) {
                outRect.set(0, 0, 0, 0)
                return
            }
            val viewType = domain.viewTypeAt(parent, pos)
            val base = spec.offsetsByViewType[viewType] ?: spec.offsets
            var left = base.left
            var top = base.top
            var right = base.right
            var bottom = base.bottom
            val div = spec.divider
            if (div != null && !div.drawOver && div.thickness > 0 && (div.viewTypes == null || viewType in div.viewTypes)) {
                val edges = computeEdges(parent, view, pos, state.itemCount, div)
                val t = div.thickness
                if (edges.left) left += t
                if (edges.top) top += t
                if (edges.right) right += t
                if (edges.bottom) bottom += t
            }
            outRect.set(left, top, right, bottom)
        }

        override fun onDraw(c: Canvas, parent: RecyclerView, state: RecyclerView.State) =
            drawDividers(c, parent, state, over = false)

        override fun onDrawOver(c: Canvas, parent: RecyclerView, state: RecyclerView.State) =
            drawDividers(c, parent, state, over = true)

        private fun drawDividers(c: Canvas, parent: RecyclerView, state: RecyclerView.State, over: Boolean) {
            val div = spec.divider ?: return
            if (div.thickness <= 0 || div.drawOver != over) return
            val childCount = parent.childCount
            if (childCount == 0) return

            val saved = c.save()
            if (parent.clipToPadding) {
                c.clipRect(
                    parent.paddingLeft,
                    parent.paddingTop,
                    parent.width - parent.paddingRight,
                    parent.height - parent.paddingBottom,
                )
            }
            val isRtl = parent.layoutDirection == View.LAYOUT_DIRECTION_RTL
            val itemCount = state.itemCount
            val baseAlpha = Color.alpha(div.color)
            paint.color = div.color
            val t = div.thickness
            val startInset = if (isRtl) div.insetEnd else div.insetStart
            val endInset = if (isRtl) div.insetStart else div.insetEnd

            for (i in 0 until childCount) {
                val child = parent.getChildAt(i)
                val pos = parent.getChildAdapterPosition(child)
                if (pos == RecyclerView.NO_POSITION) continue
                val viewType = domain.viewTypeAt(parent, pos)
                if (div.viewTypes != null && viewType !in div.viewTypes) continue
                val edges = computeEdges(parent, child, pos, itemCount, div)
                if (!edges.left && !edges.top && !edges.right && !edges.bottom) continue

                parent.getDecoratedBoundsWithMargins(child, bounds)
                val tx = Math.round(child.translationX)
                val ty = Math.round(child.translationY)
                paint.alpha = Math.round(baseAlpha * child.alpha)

                if (edges.top) {
                    val l = bounds.left + tx + startInset
                    val r = bounds.right + tx - endInset
                    if (l < r) c.drawRect(l.toFloat(), (bounds.top + ty).toFloat(), r.toFloat(), (bounds.top + ty + t).toFloat(), paint)
                }
                if (edges.bottom) {
                    val l = bounds.left + tx + startInset
                    val r = bounds.right + tx - endInset
                    if (l < r) c.drawRect(l.toFloat(), (bounds.bottom + ty - t).toFloat(), r.toFloat(), (bounds.bottom + ty).toFloat(), paint)
                }
                if (edges.left) {
                    val topY = bounds.top + ty + div.insetStart
                    val botY = bounds.bottom + ty - div.insetEnd
                    if (topY < botY) c.drawRect((bounds.left + tx).toFloat(), topY.toFloat(), (bounds.left + tx + t).toFloat(), botY.toFloat(), paint)
                }
                if (edges.right) {
                    val topY = bounds.top + ty + div.insetStart
                    val botY = bounds.bottom + ty - div.insetEnd
                    if (topY < botY) c.drawRect((bounds.right + tx - t).toFloat(), topY.toFloat(), (bounds.right + tx).toFloat(), botY.toFloat(), paint)
                }
            }
            c.restoreToCount(saved)
        }

        private fun computeEdges(parent: RecyclerView, child: View, pos: Int, itemCount: Int, div: Divider): Edges {
            val wantV = div.orientation == DIVIDER_VERTICAL || div.orientation == DIVIDER_BOTH
            val wantH = div.orientation == DIVIDER_HORIZONTAL || div.orientation == DIVIDER_BOTH
            return when (val lm = parent.layoutManager) {
                is GridLayoutManager -> {
                    val lookup = lm.spanSizeLookup
                    val spanCount = lm.spanCount
                    val group = lookup.getSpanGroupIndex(pos, spanCount)
                    val lastGroup = if (itemCount > 0) lookup.getSpanGroupIndex(itemCount - 1, spanCount) else 0
                    val spanIdx = lookup.getSpanIndex(pos, spanCount)
                    val spanSize = lookup.getSpanSize(pos)
                    if (lm.orientation == RecyclerView.VERTICAL) {
                        val isFirstRow = group == 0
                        val isLastRow = group == lastGroup
                        val isFirstCol = spanIdx == 0
                        val isLastCol = spanIdx + spanSize >= spanCount
                        Edges(
                            left = wantH && isFirstCol && div.showBeforeFirst,
                            top = wantV && (if (lm.reverseLayout) !isLastRow || div.showAfterLast else isFirstRow && div.showBeforeFirst),
                            right = wantH && (!isLastCol || div.showAfterLast),
                            bottom = wantV && (if (lm.reverseLayout) isFirstRow && div.showBeforeFirst else !isLastRow || div.showAfterLast),
                        )
                    } else {
                        val isFirstCol = group == 0
                        val isLastCol = group == lastGroup
                        val isFirstRow = spanIdx == 0
                        val isLastRow = spanIdx + spanSize >= spanCount
                        Edges(
                            left = wantH && (if (lm.reverseLayout) !isLastCol || div.showAfterLast else isFirstCol && div.showBeforeFirst),
                            top = wantV && isFirstRow && div.showBeforeFirst,
                            right = wantH && (if (lm.reverseLayout) isFirstCol && div.showBeforeFirst else !isLastCol || div.showAfterLast),
                            bottom = wantV && (!isLastRow || div.showAfterLast),
                        )
                    }
                }
                is LinearLayoutManager -> {
                    if (lm.orientation == RecyclerView.VERTICAL) {
                        Edges(
                            left = wantH && div.showBeforeFirst,
                            top = wantV && (if (lm.reverseLayout) pos < itemCount - 1 || div.showAfterLast else pos == 0 && div.showBeforeFirst),
                            right = wantH && div.showAfterLast,
                            bottom = wantV && (if (lm.reverseLayout) pos == 0 && div.showBeforeFirst else pos < itemCount - 1 || div.showAfterLast),
                        )
                    } else {
                        Edges(
                            left = wantH && (if (lm.reverseLayout) pos < itemCount - 1 || div.showAfterLast else pos == 0 && div.showBeforeFirst),
                            top = wantV && div.showBeforeFirst,
                            right = wantH && (if (lm.reverseLayout) pos == 0 && div.showBeforeFirst else pos < itemCount - 1 || div.showAfterLast),
                            bottom = wantV && div.showAfterLast,
                        )
                    }
                }
                is StaggeredGridLayoutManager -> {
                    val lp = child.layoutParams as? StaggeredGridLayoutManager.LayoutParams
                    val spanIdx = lp?.spanIndex ?: 0
                    val isFull = lp?.isFullSpan == true
                    val spanCount = lm.spanCount
                    if (lm.orientation == RecyclerView.VERTICAL) {
                        Edges(
                            left = wantH && (spanIdx == 0 || isFull) && div.showBeforeFirst,
                            top = wantV && pos == 0 && div.showBeforeFirst,
                            right = wantH && (isFull || spanIdx < spanCount - 1 || div.showAfterLast),
                            bottom = wantV && (pos < itemCount - 1 || div.showAfterLast),
                        )
                    } else {
                        Edges(
                            left = wantH && pos == 0 && div.showBeforeFirst,
                            top = wantV && (spanIdx == 0 || isFull) && div.showBeforeFirst,
                            right = wantH && (pos < itemCount - 1 || div.showAfterLast),
                            bottom = wantV && (isFull || spanIdx < spanCount - 1 || div.showAfterLast),
                        )
                    }
                }
                else -> Edges(
                    left = wantH && div.showBeforeFirst,
                    top = wantV && pos == 0 && div.showBeforeFirst,
                    right = wantH && div.showAfterLast,
                    bottom = wantV && (pos < itemCount - 1 || div.showAfterLast),
                )
            }
        }
    }

    internal companion object {
        const val DIVIDER_VERTICAL = 0
        const val DIVIDER_HORIZONTAL = 1
        const val DIVIDER_BOTH = 2
        private val ZERO_OFFSETS = Offsets(0, 0, 0, 0)
    }
}
