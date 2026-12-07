// Text layout on TextView: line breaking, hyphenation, justification, CJK line breaking, the text's
// languages, marquee repeats, horizontal scaling, line height and font metrics, selecting all on
// focus, the cursor and the selection handles; the keyboard's languages on EditText. The JS side is
// in builtin/parts/49-text-layout.js.
//
// Everything here is state that JS keeps: this side is only told what to set (no reads). JS has
// already checked types, names and ranges on the spot; this side only validates. Lengths arrive in
// pixels (JS converted them with the activity's density).
package nacre.runtime

import android.graphics.Paint
import android.graphics.drawable.Drawable
import android.graphics.text.LineBreakConfig
import android.os.Build
import android.os.LocaleList
import android.text.Layout
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.TextView

internal class TextLayoutDomain(host: DomainHost) : Domain(host) {

    // Registered again here (same JS class name) so that NativeBridge also asks this domain about
    // TextView's members; EditText is a TextView
    override val classes: Map<Class<*>, String> = mapOf(TextView::class.java to "TextView")

    // ---- Enums ----

    private val breakStrategies = EnumTable(
        "simple" to Layout.BREAK_STRATEGY_SIMPLE,
        "highQuality" to Layout.BREAK_STRATEGY_HIGH_QUALITY,
        "balanced" to Layout.BREAK_STRATEGY_BALANCED,
    )
    private val hyphenations = EnumTable(
        *buildList<Pair<String, Int>> {
            add("none" to Layout.HYPHENATION_FREQUENCY_NONE)
            add("normal" to Layout.HYPHENATION_FREQUENCY_NORMAL)
            add("full" to Layout.HYPHENATION_FREQUENCY_FULL)
            if (Build.VERSION.SDK_INT >= 33) {
                add("normalFast" to Layout.HYPHENATION_FREQUENCY_NORMAL_FAST)
                add("fullFast" to Layout.HYPHENATION_FREQUENCY_FULL_FAST)
            }
        }.toTypedArray(),
    )
    private val justifications = EnumTable(
        *buildList<Pair<String, Int>> {
            add("none" to Layout.JUSTIFICATION_MODE_NONE)
            add("interWord" to Layout.JUSTIFICATION_MODE_INTER_WORD)
            if (Build.VERSION.SDK_INT >= 35) add("interCharacter" to Layout.JUSTIFICATION_MODE_INTER_CHARACTER)
        }.toTypedArray(),
    )
    // LineBreakConfig.LINE_BREAK_STYLE_* (Android 13 and later). UNSPECIFIED (-1, "take it from
    // elsewhere") is not a name: on TextView the default is none
    private val lineBreakStyles = EnumTable(
        *buildList<Pair<String, Int>> {
            if (Build.VERSION.SDK_INT >= 33) {
                add("none" to LineBreakConfig.LINE_BREAK_STYLE_NONE)
                add("loose" to LineBreakConfig.LINE_BREAK_STYLE_LOOSE)
                add("normal" to LineBreakConfig.LINE_BREAK_STYLE_NORMAL)
                add("strict" to LineBreakConfig.LINE_BREAK_STYLE_STRICT)
            }
            if (Build.VERSION.SDK_INT >= 35) {
                add("noBreak" to LineBreakConfig.LINE_BREAK_STYLE_NO_BREAK)
                add("auto" to LineBreakConfig.LINE_BREAK_STYLE_AUTO)
            }
        }.toTypedArray(),
    )
    private val lineBreakWordStyles = EnumTable(
        *buildList<Pair<String, Int>> {
            if (Build.VERSION.SDK_INT >= 33) {
                add("none" to LineBreakConfig.LINE_BREAK_WORD_STYLE_NONE)
                add("phrase" to LineBreakConfig.LINE_BREAK_WORD_STYLE_PHRASE)
            }
            if (Build.VERSION.SDK_INT >= 35) add("auto" to LineBreakConfig.LINE_BREAK_WORD_STYLE_AUTO)
        }.toTypedArray(),
    )

    override val enums: Map<String, EnumTable<*>> = buildMap {
        put("breakStrategy", breakStrategies)
        put("hyphenationFrequency", hyphenations)
        put("justificationMode", justifications)
        if (Build.VERSION.SDK_INT >= 33) {
            put("lineBreakStyle", lineBreakStyles)
            put("lineBreakWordStyle", lineBreakWordStyles)
        }
    }

    // ---- Reading arguments ----

    private fun bool(value: Any?, where: String): Boolean =
        value as? Boolean ?: throw NacreTypeError("$where: expected a boolean")

    private fun number(value: Any?, where: String): Double {
        val n = value as? Double ?: throw NacreTypeError("$where: expected a number")
        if (!n.isFinite()) throw NacreTypeError("$where: expected a finite number")
        return n
    }

    private fun int(value: Any?, where: String): Int {
        val n = number(value, where)
        if (n != Math.floor(n) || n < Int.MIN_VALUE || n > Int.MAX_VALUE) throw NacreTypeError("$where: expected an integer")
        return n.toInt()
    }

    // null, or a non-empty list of language tags
    private fun locales(value: Any?, where: String): LocaleList? {
        if (value == null) return null
        val tags = value as? List<*> ?: throw NacreTypeError("$where: expected an array of language tags or null")
        if (tags.isEmpty() || tags.any { it !is String }) throw NacreTypeError("$where: expected language tags")
        return LocaleList.forLanguageTags(tags.joinToString(","))
    }

    private fun requireSdk(level: Int, name: String) {
        if (Build.VERSION.SDK_INT < level) throw NacreTypeError("$name requires API $level")
    }

    // ---- Writing ----

    override fun write(target: Any, name: String, value: Any?): Boolean {
        val t = target as? TextView ?: return false
        when (name) {
            "breakStrategy" -> t.breakStrategy = breakStrategies.forProperty(name, value)
            "hyphenationFrequency" -> t.hyphenationFrequency = hyphenations.forProperty(name, value)
            "justificationMode" -> t.justificationMode = justifications.forProperty(name, value)
            "lineBreakStyle" -> {
                requireSdk(33, name)
                t.lineBreakStyle = lineBreakStyles.forProperty(name, value)
            }
            "lineBreakWordStyle" -> {
                requireSdk(33, name)
                t.lineBreakWordStyle = lineBreakWordStyles.forProperty(name, value)
            }
            // null goes back to the system's languages
            "textLocales" -> t.textLocales = locales(value, name) ?: LocaleList.getDefault()
            "marqueeRepeatLimit" -> {
                val n = int(value, name)
                if (n < -1) throw NacreTypeError("$name: expected a count, or -1 for forever")
                t.marqueeRepeatLimit = n
            }
            "textScaleX" -> t.textScaleX = number(value, name).toFloat()
            "isElegantTextHeight" -> t.isElegantTextHeight = bool(value, name)
            "isFallbackLineSpacing" -> t.isFallbackLineSpacing = bool(value, name)
            "useBoundsForWidth" -> {
                requireSdk(35, name)
                t.useBoundsForWidth = bool(value, name)
            }
            "shiftDrawingOffsetForStartOverhang" -> {
                requireSdk(35, name)
                t.shiftDrawingOffsetForStartOverhang = bool(value, name)
            }
            "isLocalePreferredLineHeightForMinimumUsed" -> {
                requireSdk(35, name)
                t.isLocalePreferredLineHeightForMinimumUsed = bool(value, name)
            }
            // [ascent, descent, top, bottom, leading] in pixels, or null
            "minimumFontMetrics" -> {
                requireSdk(35, name)
                t.minimumFontMetrics = if (value == null) null else {
                    val v = value as? List<*> ?: throw NacreTypeError("$name: expected five numbers or null")
                    if (v.size != 5) throw NacreTypeError("$name: expected five numbers or null")
                    Paint.FontMetrics().apply {
                        ascent = number(v[0], name).toFloat()
                        descent = number(v[1], name).toFloat()
                        top = number(v[2], name).toFloat()
                        bottom = number(v[3], name).toFloat()
                        leading = number(v[4], name).toFloat()
                    }
                }
            }
            "selectAllOnFocus" -> t.setSelectAllOnFocus(bool(value, name))
            "imeHintLocales" -> {
                val edit = t as? EditText ?: return false
                edit.imeHintLocales = locales(value, name)
                // The keyboard reads it when input starts: restart the input of a field that has it
                val imm = edit.context.getSystemService(InputMethodManager::class.java)
                if (imm != null && imm.isActive(edit)) imm.restartInput(edit)
            }
            else -> return false
        }
        return true
    }

    // ---- The cursor and the selection handles ----

    // The theme's drawable for one of the four, as TextView gets it when it is created
    private fun themeDrawable(t: TextView, attr: Int): Drawable? {
        val a = t.context.obtainStyledAttributes(intArrayOf(attr))
        try {
            return a.getDrawable(0)
        } finally {
            a.recycle()
        }
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        val t = target as? TextView ?: return null
        // Only these four are this domain's; other calls on a TextView (with other objects as
        // arguments) belong to other domains
        if (name !in drawableSlots || Build.VERSION.SDK_INT < 29) return null
        val given = objects.getOrNull(0) as? Drawable
        when (name) {
            "@textCursorDrawable" ->
                t.textCursorDrawable = given ?: themeDrawable(t, android.R.attr.textCursorDrawable)
            "@textSelectHandle" ->
                themeOrGiven(given, t, android.R.attr.textSelectHandle)?.let { t.setTextSelectHandle(it) }
            "@textSelectHandleLeft" ->
                themeOrGiven(given, t, android.R.attr.textSelectHandleLeft)?.let { t.setTextSelectHandleLeft(it) }
            "@textSelectHandleRight" ->
                themeOrGiven(given, t, android.R.attr.textSelectHandleRight)?.let { t.setTextSelectHandleRight(it) }
            else -> return null
        }
        return "null"
    }

    private val drawableSlots = setOf("@textCursorDrawable", "@textSelectHandle", "@textSelectHandleLeft", "@textSelectHandleRight")

    // The handles cannot be set to null in Java: null takes the theme's back
    private fun themeOrGiven(given: Drawable?, t: TextView, attr: Int): Drawable? = given ?: themeDrawable(t, attr)
}
