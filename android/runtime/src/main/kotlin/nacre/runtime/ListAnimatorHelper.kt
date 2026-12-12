// RecyclerView ItemAnimator support: DefaultItemAnimator and JS-driven custom SimpleItemAnimator
// (RecyclerViewItemAnimator). Custom item animations dispatch @itemanimate synchronously to JS,
// track active animations by id/holder, support cancellation via endAnimation / endAnimations,
// and reset ViewHolder properties before recycling.
package nacre.runtime

import android.view.View
import androidx.recyclerview.widget.DefaultItemAnimator
import androidx.recyclerview.widget.RecyclerView
import androidx.recyclerview.widget.SimpleItemAnimator

internal class ListAnimatorHelper(private val domain: ListDomain, private val host: DomainHost) {

    fun setItemAnimator(rv: RecyclerView, spec: Map<*, *>?) {
        if (spec == null) {
            rv.itemAnimator = null
            return
        }
        val kind = spec["kind"] as? String ?: "default"
        if (kind == "custom") {
            val token = domain.intArg(spec["token"], "token")
            val current = rv.itemAnimator
            val animator = if (current is NacreCustomItemAnimator && current.token == token) {
                current
            } else {
                NacreCustomItemAnimator(rv, token).also { rv.itemAnimator = it }
            }
            animator.addDuration = domain.longArg(spec["addDuration"], "addDuration")
            animator.removeDuration = domain.longArg(spec["removeDuration"], "removeDuration")
            animator.moveDuration = domain.longArg(spec["moveDuration"], "moveDuration")
            animator.changeDuration = domain.longArg(spec["changeDuration"], "changeDuration")
            animator.supportsChangeAnimations = spec["supportsChangeAnimations"] == true
            animator.hasAdd = spec["hasAdd"] == true
            animator.hasRemove = spec["hasRemove"] == true
            animator.hasMove = spec["hasMove"] == true
            animator.hasChange = spec["hasChange"] == true
            return
        }
        val animator = rv.itemAnimator as? DefaultItemAnimator ?: DefaultItemAnimator().also { rv.itemAnimator = it }
        animator.addDuration = domain.longArg(spec["addDuration"], "addDuration")
        animator.removeDuration = domain.longArg(spec["removeDuration"], "removeDuration")
        animator.moveDuration = domain.longArg(spec["moveDuration"], "moveDuration")
        animator.changeDuration = domain.longArg(spec["changeDuration"], "changeDuration")
        animator.supportsChangeAnimations = spec["supportsChangeAnimations"] == true
    }

    fun isRunning(rv: RecyclerView): Boolean = rv.itemAnimator?.isRunning == true

    fun endAnimation(rv: RecyclerView, view: View?) {
        if (view == null) return
        val holder = domain.holderOf(rv, view) ?: return
        rv.itemAnimator?.endAnimation(holder)
    }

    fun endAnimations(rv: RecyclerView) {
        rv.itemAnimator?.endAnimations()
    }

    fun finish(rv: RecyclerView, animId: Int) {
        (rv.itemAnimator as? NacreCustomItemAnimator)?.finishFromJs(animId)
    }

    private inner class NacreCustomItemAnimator(
        private val rv: RecyclerView,
        val token: Int,
    ) : SimpleItemAnimator() {

        var hasAdd = false
        var hasRemove = false
        var hasMove = false
        var hasChange = false

        private var nextAnimId = 1
        private var inStartDispatch = false

        private inner class Entry(
            val animId: Int,
            val kind: Int,
            val holder: RecyclerView.ViewHolder,
            val otherHolder: RecyclerView.ViewHolder? = null,
            var finishedSync: Boolean = false,
        )

        private val byId = HashMap<Int, Entry>()
        private val byHolder = HashMap<RecyclerView.ViewHolder, Entry>()

        override fun runPendingAnimations() {}

        override fun isRunning(): Boolean = byId.isNotEmpty()

        override fun animateAdd(holder: RecyclerView.ViewHolder): Boolean {
            val h = domain.asHolder(holder)
            if (!hasAdd || h == null || h.empty) {
                dispatchAddFinished(holder)
                return false
            }
            endAnimation(holder)
            val id = nextAnimId++
            val entry = Entry(id, KIND_ADD, holder)
            byId[id] = entry
            byHolder[holder] = entry
            dispatchAddStarting(holder)
            val keyJson = h.boundKey?.let(domain::quoteString) ?: "null"
            emitStart(
                "\"kind\":\"add\",\"animId\":$id,\"holder\":${h.id},\"id\":$keyJson," +
                    "\"viewType\":${domain.quoteString(h.boundViewType)},\"duration\":$addDuration",
            )
            if (entry.finishedSync) {
                dispatchAddFinished(holder)
                return false
            }
            return true
        }

        override fun animateRemove(holder: RecyclerView.ViewHolder): Boolean {
            val h = domain.asHolder(holder)
            if (!hasRemove || h == null || h.empty) {
                dispatchRemoveFinished(holder)
                return false
            }
            endAnimation(holder)
            val id = nextAnimId++
            val entry = Entry(id, KIND_REMOVE, holder)
            byId[id] = entry
            byHolder[holder] = entry
            dispatchRemoveStarting(holder)
            val keyJson = h.boundKey?.let(domain::quoteString) ?: "null"
            emitStart(
                "\"kind\":\"remove\",\"animId\":$id,\"holder\":${h.id},\"id\":$keyJson," +
                    "\"viewType\":${domain.quoteString(h.boundViewType)},\"duration\":$removeDuration",
            )
            if (entry.finishedSync) {
                resetView(holder.itemView)
                dispatchRemoveFinished(holder)
                return false
            }
            return true
        }

        override fun animateMove(holder: RecyclerView.ViewHolder, fromX: Int, fromY: Int, toX: Int, toY: Int): Boolean {
            val h = domain.asHolder(holder)
            if (!hasMove || h == null || h.empty) {
                dispatchMoveFinished(holder)
                return false
            }
            val startX = fromX + Math.round(holder.itemView.translationX)
            val startY = fromY + Math.round(holder.itemView.translationY)
            endAnimation(holder)
            val dx = toX - startX
            val dy = toY - startY
            if (dx == 0 && dy == 0) {
                dispatchMoveFinished(holder)
                return false
            }
            val id = nextAnimId++
            val entry = Entry(id, KIND_MOVE, holder)
            byId[id] = entry
            byHolder[holder] = entry
            val d = rv.resources.displayMetrics.density.toString().toDouble()
            dispatchMoveStarting(holder)
            val keyJson = h.boundKey?.let(domain::quoteString) ?: "null"
            emitStart(
                "\"kind\":\"move\",\"animId\":$id,\"holder\":${h.id},\"id\":$keyJson," +
                    "\"viewType\":${domain.quoteString(h.boundViewType)}," +
                    "\"fromX\":${startX / d},\"fromY\":${startY / d}," +
                    "\"toX\":${toX / d},\"toY\":${toY / d}," +
                    "\"deltaX\":${dx / d},\"deltaY\":${dy / d},\"duration\":$moveDuration",
            )
            if (entry.finishedSync) {
                dispatchMoveFinished(holder)
                return false
            }
            return true
        }

        override fun animateChange(
            oldHolder: RecyclerView.ViewHolder,
            newHolder: RecyclerView.ViewHolder?,
            fromLeft: Int,
            fromTop: Int,
            toLeft: Int,
            toTop: Int,
        ): Boolean {
            if (oldHolder === newHolder) {
                return animateMove(oldHolder, fromLeft, fromTop, toLeft, toTop)
            }
            if (!hasChange || !supportsChangeAnimations) {
                dispatchChangeFinished(oldHolder, true)
                if (newHolder != null) dispatchChangeFinished(newHolder, false)
                return false
            }
            val prevTx = oldHolder.itemView.translationX
            val prevTy = oldHolder.itemView.translationY
            endAnimation(oldHolder)
            if (newHolder != null) endAnimation(newHolder)

            val oh = domain.asHolder(oldHolder)
            if (oh == null || oh.empty) {
                dispatchChangeFinished(oldHolder, true)
                if (newHolder != null) dispatchChangeFinished(newHolder, false)
                return false
            }
            val nh = newHolder?.let(domain::asHolder)?.takeIf { !it.empty }
            val startX = fromLeft + Math.round(prevTx)
            val startY = fromTop + Math.round(prevTy)
            val dx = toLeft - startX
            val dy = toTop - startY
            val id = nextAnimId++
            val entry = Entry(id, KIND_CHANGE, oldHolder, newHolder)
            byId[id] = entry
            byHolder[oldHolder] = entry
            if (newHolder != null) byHolder[newHolder] = entry

            val d = rv.resources.displayMetrics.density.toString().toDouble()
            dispatchChangeStarting(oldHolder, true)
            if (newHolder != null) dispatchChangeStarting(newHolder, false)
            val keyJson = oh.boundKey?.let(domain::quoteString) ?: "null"
            val newType = nh?.boundViewType ?: oh.boundViewType
            emitStart(
                "\"kind\":\"change\",\"animId\":$id,\"oldHolder\":${oh.id},\"newHolder\":${nh?.id ?: "null"}," +
                    "\"id\":$keyJson,\"oldViewType\":${domain.quoteString(oh.boundViewType)}," +
                    "\"newViewType\":${domain.quoteString(newType)}," +
                    "\"fromX\":${startX / d},\"fromY\":${startY / d}," +
                    "\"toX\":${toLeft / d},\"toY\":${toTop / d}," +
                    "\"deltaX\":${dx / d},\"deltaY\":${dy / d},\"duration\":$changeDuration",
            )
            if (entry.finishedSync) {
                resetView(oldHolder.itemView)
                dispatchChangeFinished(oldHolder, true)
                if (newHolder != null) dispatchChangeFinished(newHolder, false)
                return false
            }
            return true
        }

        fun finishFromJs(animId: Int) {
            val entry = byId.remove(animId) ?: return
            byHolder.remove(entry.holder)
            entry.otherHolder?.let { byHolder.remove(it) }
            if (inStartDispatch) {
                entry.finishedSync = true
                return
            }
            if (entry.kind == KIND_REMOVE || entry.kind == KIND_CHANGE) {
                resetView(entry.holder.itemView)
            }
            dispatchFinished(entry)
            if (!isRunning) dispatchAnimationsFinished()
        }

        override fun endAnimation(item: RecyclerView.ViewHolder) {
            val entry = byHolder.remove(item) ?: return
            byId.remove(entry.animId)
            byHolder.remove(entry.holder)
            entry.otherHolder?.let { byHolder.remove(it) }
            emitCancel(entry.animId)
            resetView(entry.holder.itemView)
            entry.otherHolder?.let { resetView(it.itemView) }
            dispatchFinished(entry)
            if (!isRunning) dispatchAnimationsFinished()
        }

        override fun endAnimations() {
            if (byId.isEmpty()) {
                dispatchAnimationsFinished()
                return
            }
            val snapshot = byId.values.toList()
            byId.clear()
            byHolder.clear()
            for (entry in snapshot) {
                emitCancel(entry.animId)
                resetView(entry.holder.itemView)
                entry.otherHolder?.let { resetView(it.itemView) }
                dispatchFinished(entry)
            }
            dispatchAnimationsFinished()
        }

        private fun dispatchFinished(entry: Entry) {
            when (entry.kind) {
                KIND_ADD -> dispatchAddFinished(entry.holder)
                KIND_REMOVE -> dispatchRemoveFinished(entry.holder)
                KIND_MOVE -> dispatchMoveFinished(entry.holder)
                KIND_CHANGE -> {
                    dispatchChangeFinished(entry.holder, true)
                    entry.otherHolder?.let { dispatchChangeFinished(it, false) }
                }
            }
        }

        private fun resetView(view: View) {
            view.alpha = 1f
            view.translationX = 0f
            view.translationY = 0f
            view.translationZ = 0f
            view.scaleX = 1f
            view.scaleY = 1f
            view.rotation = 0f
            view.rotationX = 0f
            view.rotationY = 0f
        }

        private fun emitStart(fields: String) {
            inStartDispatch = true
            try {
                host.emitter.jsonNow(rv, ANIMATE, "{\"detail\":{\"phase\":\"start\",$fields}}", "CustomEvent", false)
            } finally {
                inStartDispatch = false
            }
        }

        private fun emitCancel(animId: Int) {
            host.emitter.jsonNow(rv, ANIMATE, "{\"detail\":{\"phase\":\"cancel\",\"animId\":$animId}}", "CustomEvent", false)
        }
    }

    private companion object {
        const val ANIMATE = "@itemanimate"
        const val KIND_ADD = 1
        const val KIND_REMOVE = 2
        const val KIND_MOVE = 3
        const val KIND_CHANGE = 4
    }
}
