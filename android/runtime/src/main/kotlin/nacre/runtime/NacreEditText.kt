// The native object created when a JS EditText is attached. Following the override-point rule:
// capabilities that can only be obtained by overriding get a fixed native implementation written by
// the runtime, and system notifications are turned into events. Overridden here:
//
// - onSelectionChanged: the cursor or selection moved (Java only reports this to subclasses) ->
//   selectionchange
// - setText: a note is made when content is written from code, so beforeinput and input are only
//   dispatched for user input (same as the Web)
//
// A fixed InputFilter is also installed (every change the user makes passes through it first): it
// dispatches beforeinput synchronously, and if a listener calls preventDefault() the change is not
// made; then it truncates by maxLength. And a TextWatcher: dispatches input after the user's
// change.
//
// Native does not hold JS objects: events go to the runtime through Events, and are only sent when
// someone subscribed (InputDomain turns the switch on when subscribing).
package nacre.runtime

import android.content.Context
import android.text.Editable
import android.text.InputFilter
import android.text.Spanned
import android.text.TextWatcher
import android.widget.EditText

internal class NacreEditText(context: Context, private val events: Events) : EditText(context, null, 0) {

    interface Events {
        // Dispatched synchronously; returns true to make the change as usual, false if a listener
        // called preventDefault()
        fun beforeInput(view: NacreEditText, start: Int, end: Int, data: String, composing: Boolean): Boolean
        fun input(view: NacreEditText)
        fun selectionChange(view: NacreEditText)
    }

    // Only sent when someone subscribed (switched by InputDomain.subscribe)
    var wantsBeforeInput = false
    var wantsInput = false
    var wantsSelectionChange = false

    // The maximum number of UTF-16 code units the user can enter; null means no limit. Only limits
    // user input
    var maxLength: Int? = null

    // Content is being written from code (inside setText): the filter lets it through, and
    // beforeinput and input are not dispatched
    private var programmatic = 0

    // beforeinput is being dispatched: content or selection written from code in a listener is
    // applied after this change completes (no re-entry while the Editable is half-modified)
    private var inBeforeInput = false

    init {
        filters = arrayOf(UserEditFilter())
        addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {}
            override fun afterTextChanged(s: Editable?) {
                if (wantsInput && programmatic == 0) events.input(this@NacreEditText)
            }
        })
    }

    override fun setText(text: CharSequence?, type: BufferType?) {
        // The superclass constructor already calls this (at that point this class's own fields are
        // not initialized yet: programmatic is 0, inBeforeInput is false)
        if (inBeforeInput) {
            post { setText(text, type) }
            return
        }
        programmatic++
        try {
            super.setText(text, type)
        } finally {
            programmatic--
        }
    }

    // Writes the selection (JS's selection): clamped to the content length; writes from a
    // beforeinput listener wait until this change completes
    fun select(start: Int, end: Int) {
        if (inBeforeInput) {
            post { select(start, end) }
            return
        }
        val length = text.length
        setSelection(start.coerceIn(0, length), end.coerceIn(0, length))
    }

    override fun onSelectionChanged(selStart: Int, selEnd: Int) {
        super.onSelectionChanged(selStart, selEnd)
        // The superclass constructor also calls this, when wantsSelectionChange is still false
        if (wantsSelectionChange) events.selectionChange(this)
    }

    private inner class UserEditFilter : InputFilter {
        override fun filter(source: CharSequence, start: Int, end: Int, dest: Spanned, dstart: Int, dend: Int): CharSequence? {
            if (programmatic > 0 || inBeforeInput) return null
            val composing = isComposing(source, start, end)
            if (wantsBeforeInput) {
                inBeforeInput = true
                val proceed = try {
                    events.beforeInput(this@NacreEditText, dstart, dend, source.subSequence(start, end).toString(), composing)
                } finally {
                    inBeforeInput = false
                }
                // No change: put back the segment that was going to be replaced, as it was
                if (!proceed) return dest.subSequence(dstart, dend)
            }
            val max = maxLength ?: return null
            // Do not truncate while composing (pinyin not yet converted to characters); truncate
            // when the characters are committed: pinyin cut halfway confuses the input method
            if (composing) return null
            val keep = max - (dest.length - (dend - dstart))
            if (keep >= end - start) return null
            if (keep <= 0) return ""
            // Do not cut a character in half (a surrogate pair)
            var cut = start + keep
            if (Character.isHighSurrogate(source[cut - 1])) cut--
            return if (cut == start) "" else source.subSequence(start, cut)
        }
    }

    // The input method is composing: the replacement segment carries the SPAN_COMPOSING mark
    private fun isComposing(source: CharSequence, start: Int, end: Int): Boolean {
        if (source !is Spanned) return false
        return source.getSpans(start, end, Any::class.java).any {
            (source.getSpanFlags(it) and Spanned.SPAN_COMPOSING) != 0
        }
    }
}
