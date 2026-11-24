// The text group: on TextView, font size, color, typeface, alignment, line count, ellipsis, line
// height, letter spacing, selectability, measuring, font features and variable font axes,
// baseline-based height, auto-sizing, underline and strikethrough (paintFlags), text shadow;
// textAlignment on View; and Typeface. The JS side is in builtin/parts/32-text.js.
//
// The TextView and View classes are also registered by ViewDomain; they are registered again here
// (same JS class names) so that NativeBridge also asks this domain about their members.
//
// Rules for binding classes: integer constants → string enums, with the mapping between names and
// values only here (EnumTable in Enums.kt): an invalid write in a property position throws
// NacreWarning (JS logs a warning, the value is unchanged), an invalid method argument throws
// NacreTypeError. Colors are parsed on the JS side from CSS syntax into unsigned ARGB numbers
// (colorArgument / colorProperty in 30-appearance.js); this side only accepts numbers. JS has
// already converted the types per Web IDL; this side only validates.
package nacre.runtime

import android.graphics.Paint
import android.graphics.Typeface
import android.os.Build
import android.text.TextUtils
import android.util.TypedValue
import android.view.View
import android.widget.TextView
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.roundToInt

internal class TextDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        View::class.java to "View",
        TextView::class.java to "TextView",
        Typeface::class.java to "Typeface",
    )

    // ---- Enums ----

    // TypedValue.COMPLEX_UNIT_*: drop the prefix, lowercase
    private val units = EnumTable(
        "px" to TypedValue.COMPLEX_UNIT_PX,
        "dip" to TypedValue.COMPLEX_UNIT_DIP,
        "sp" to TypedValue.COMPLEX_UNIT_SP,
        "pt" to TypedValue.COMPLEX_UNIT_PT,
        "in" to TypedValue.COMPLEX_UNIT_IN,
        "mm" to TypedValue.COMPLEX_UNIT_MM,
    )

    // Typeface.NORMAL / BOLD / ITALIC / BOLD_ITALIC
    private val styles = EnumTable(
        "normal" to Typeface.NORMAL,
        "bold" to Typeface.BOLD,
        "italic" to Typeface.ITALIC,
        "boldItalic" to Typeface.BOLD_ITALIC,
    )

    // TextUtils.TruncateAt (a Java enum, not integer constants; the same rule applies); null means
    // no ellipsis
    private val ellipsizes = EnumTable(
        "start" to TextUtils.TruncateAt.START,
        "middle" to TextUtils.TruncateAt.MIDDLE,
        "end" to TextUtils.TruncateAt.END,
        "marquee" to TextUtils.TruncateAt.MARQUEE,
    )

    // View.TEXT_ALIGNMENT_*
    private val alignments = EnumTable(
        "inherit" to View.TEXT_ALIGNMENT_INHERIT,
        "gravity" to View.TEXT_ALIGNMENT_GRAVITY,
        "textStart" to View.TEXT_ALIGNMENT_TEXT_START,
        "textEnd" to View.TEXT_ALIGNMENT_TEXT_END,
        "center" to View.TEXT_ALIGNMENT_CENTER,
        "viewStart" to View.TEXT_ALIGNMENT_VIEW_START,
        "viewEnd" to View.TEXT_ALIGNMENT_VIEW_END,
    )

    // TextView.AUTO_SIZE_TEXT_TYPE_*
    private val autoSizeTypes = EnumTable(
        "none" to TextView.AUTO_SIZE_TEXT_TYPE_NONE,
        "uniform" to TextView.AUTO_SIZE_TEXT_TYPE_UNIFORM,
    )

    // Paint.*_FLAG: drop _FLAG, convert to camelCase. A bitmask, a string array in JS
    private val paintFlagTable = linkedMapOf(
        "antiAlias" to Paint.ANTI_ALIAS_FLAG,
        "filterBitmap" to Paint.FILTER_BITMAP_FLAG,
        "dither" to Paint.DITHER_FLAG,
        "underlineText" to Paint.UNDERLINE_TEXT_FLAG,
        "strikeThruText" to Paint.STRIKE_THRU_TEXT_FLAG,
        "fakeBoldText" to Paint.FAKE_BOLD_TEXT_FLAG,
        "linearText" to Paint.LINEAR_TEXT_FLAG,
        "subpixelText" to Paint.SUBPIXEL_TEXT_FLAG,
        "devKernText" to Paint.DEV_KERN_TEXT_FLAG,
        "embeddedBitmapText" to Paint.EMBEDDED_BITMAP_TEXT_FLAG,
        "verticalText" to Paint.VERTICAL_TEXT_FLAG,
    )
    private val paintFlagMask = paintFlagTable.values.fold(0) { acc, v -> acc or v }
    private val paintFlagNamesTable = EnumTable(*paintFlagTable.entries.map { it.key to it.value }.toTypedArray())

    private fun paintFlagNames(value: Int) = paintFlagTable.filterValues { value and it != 0 }.keys.toList()


    // ---- Reading arguments (JS has already converted them; this side only validates) ----

    private fun number(value: Any?, where: String): Double {
        val n = value as? Double
        if (n == null || !n.isFinite()) throw NacreTypeError("$where: expected a finite number")
        return n
    }

    // Colors: JS has already parsed the CSS notation into an unsigned ARGB number (0-0xFFFFFFFF)
    private fun color(value: Any?, where: String): Int {
        val n = value as? Double
        if (n == null || n < 0 || n > 0xFFFFFFFFL.toDouble() || n != Math.floor(n)) {
            throw NacreTypeError("$where: expected an ARGB color number")
        }
        return n.toLong().toInt()
    }

    // On read, hand back an unsigned number; JS writes it as '#rrggbb' / '#rrggbbaa'
    private fun colorJson(color: Int) = (color.toLong() and 0xFFFFFFFFL).toString()

    private fun bool(value: Any?, where: String): Boolean =
        value as? Boolean ?: throw NacreTypeError("$where: expected a boolean")

    private fun quoted(name: String?) = if (name == null) "null" else JSONObject.quote(name)

    // A Float is given to JSON in its own shortest form: 0.1f reads back as 0.1, not
    // 0.10000000149011612
    private fun json(f: Float) = if (f.isFinite()) f.toString() else "null"

    // ---- Properties ----

    override fun read(target: Any, name: String): String? {
        if (target is Typeface) return when (name) {
            "style" -> quoted(styles.name(target.style))
            "weight" -> target.weight.toString()
            "isBold" -> target.isBold.toString()
            "isItalic" -> target.isItalic.toString()
            else -> null
        }
        if (target is TextView) when (name) {
            "textSize" -> return json(target.textSize)
            "textSizeUnit" -> return quoted(units.name(target.textSizeUnit))
            "currentTextColor" -> return colorJson(target.currentTextColor)
            "highlightColor" -> return colorJson(target.highlightColor)
            "gravity" -> return JSONArray(Gravities.names(target.gravity)).toString()
            "maxLines" -> return target.maxLines.toString()
            "minLines" -> return target.minLines.toString()
            "ellipsize" -> return quoted(target.ellipsize?.let { ellipsizes.name(it) })
            "lineHeight" -> return target.lineHeight.toString()
            "lineSpacingExtra" -> return json(target.lineSpacingExtra)
            "lineSpacingMultiplier" -> return json(target.lineSpacingMultiplier)
            "letterSpacing" -> return json(target.letterSpacing)
            "includeFontPadding" -> return target.includeFontPadding.toString()
            "isTextSelectable" -> return target.isTextSelectable.toString()
            "lineCount" -> return target.lineCount.toString()
            "baseline" -> return target.baseline.toString()
            "fontFeatureSettings" -> return quoted(target.fontFeatureSettings)
            "fontVariationSettings" -> return quoted(target.fontVariationSettings)
            "firstBaselineToTopHeight" -> return target.firstBaselineToTopHeight.toString()
            "lastBaselineToBottomHeight" -> return target.lastBaselineToBottomHeight.toString()
            "autoSizeTextType" -> return quoted(autoSizeTypes.name(target.autoSizeTextType))
            "autoSizeMinTextSize" -> return target.autoSizeMinTextSize.toString()
            "autoSizeMaxTextSize" -> return target.autoSizeMaxTextSize.toString()
            "autoSizeStepGranularity" -> return target.autoSizeStepGranularity.toString()
            "autoSizeTextAvailableSizes" -> return JSONArray(target.autoSizeTextAvailableSizes.toList()).toString()
            "paintFlags" -> return JSONArray(paintFlagNames(target.paintFlags)).toString()
            "shadowRadius" -> return json(target.shadowRadius)
            "shadowDx" -> return json(target.shadowDx)
            "shadowDy" -> return json(target.shadowDy)
            "shadowColor" -> return colorJson(target.shadowColor)
        }
        if (target is View && name == "textAlignment") return quoted(alignments.name(target.textAlignment))
        return null
    }

    override fun write(target: Any, name: String, value: Any?): Boolean {
        if (target is TextView) when (name) {
            "highlightColor" -> { target.highlightColor = color(value, "highlightColor"); return true }
            "gravity" -> {
                val list = value as? List<*> ?: throw NacreTypeError("gravity: expected an array of strings")
                target.gravity = Gravities.forProperty(list, "gravity")
                return true
            }
            "maxLines" -> { target.maxLines = number(value, "maxLines").toInt(); return true }
            "minLines" -> { target.minLines = number(value, "minLines").toInt(); return true }
            "ellipsize" -> {
                target.ellipsize = if (value == null) null else ellipsizes.forProperty("ellipsize", value)
                return true
            }
            "lineHeight" -> { target.lineHeight = number(value, "lineHeight").toInt(); return true }
            "letterSpacing" -> {
                target.letterSpacing = number(value, "letterSpacing").toFloat()
                return true
            }
            "includeFontPadding" -> {
                target.includeFontPadding = bool(value, "includeFontPadding")
                return true
            }
            "fontFeatureSettings" -> {
                if (value != null && value !is String) throw NacreTypeError("fontFeatureSettings: expected a string or null")
                target.fontFeatureSettings = value as String?
                return true
            }
            "firstBaselineToTopHeight" -> {
                target.firstBaselineToTopHeight = number(value, "firstBaselineToTopHeight").toInt()
                return true
            }
            "lastBaselineToBottomHeight" -> {
                target.lastBaselineToBottomHeight = number(value, "lastBaselineToBottomHeight").toInt()
                return true
            }
            "paintFlags" -> {
                val list = value as? List<*> ?: throw NacreTypeError("paintFlags: expected an array of strings")
                var bits = 0
                for (name in list) bits = bits or paintFlagNamesTable.forProperty("paintFlags", name)
                // Bits outside the table (set privately by the system) are kept as is; only the
                // bits in the table are replaced
                target.paintFlags = (target.paintFlags and paintFlagMask.inv()) or bits
                return true
            }
        }
        if (target is View && name == "textAlignment") {
            target.textAlignment = alignments.forProperty("textAlignment", value)
            return true
        }
        return false
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        val tv = target as? TextView ?: return null
        when (name) {
            "setTextSize" -> when (args.size) {
                1 -> tv.setTextSize(number(args[0], name).toFloat())
                2 -> tv.setTextSize(units.forArgument("unit", args[0]),
                                    number(args[1], name).toFloat())
                else -> throw NacreTypeError("setTextSize: expected 1 or 2 arguments")
            }
            "setTextColor" -> tv.setTextColor(color(args.getOrNull(0), "setTextColor"))
            "setTypeface" -> {
                // The first argument is a Typeface or null (JS has already checked)
                val typeface = objects.getOrNull(0) as? Typeface
                if (args.size >= 2) tv.setTypeface(typeface, styles.forArgument("style", args[1]))
                else tv.typeface = typeface
            }
            "setLines" -> tv.setLines(number(args.getOrNull(0), name).toInt())
            "setLineHeight" -> when (args.size) {
                1 -> tv.lineHeight = number(args[0], name).toInt()
                2 -> {
                    val unit = units.forArgument("unit", args[0])
                    val value = number(args[1], name).toFloat()
                    if (Build.VERSION.SDK_INT >= 34) {
                        tv.setLineHeight(unit, value)
                    } else {
                        // Before Android 14 there is no version with a unit: convert to pixels and
                        // set, which does not follow later changes to the font size setting
                        tv.lineHeight = TypedValue.applyDimension(unit, value, tv.resources.displayMetrics).roundToInt()
                    }
                }
                else -> throw NacreTypeError("setLineHeight: expected 1 or 2 arguments")
            }
            "setLineSpacing" -> {
                if (args.size < 2) throw NacreTypeError("setLineSpacing: expected 2 arguments")
                tv.setLineSpacing(number(args[0], name).toFloat(), number(args[1], name).toFloat())
            }
            "setTextIsSelectable" -> tv.setTextIsSelectable(bool(args.getOrNull(0), name))
            "setFontVariationSettings" -> {
                val settings = args.getOrNull(0)
                if (settings != null && settings !is String) throw NacreTypeError("$name: expected a string or null")
                return tv.setFontVariationSettings(settings as String?).toString()
            }
            "setAutoSizeTextTypeWithDefaults" ->
                tv.setAutoSizeTextTypeWithDefaults(autoSizeTypes.forArgument("type", args.getOrNull(0)))
            "setAutoSizeTextTypeUniformWithConfiguration" -> {
                if (args.size < 4) throw NacreTypeError("$name: expected 4 arguments")
                tv.setAutoSizeTextTypeUniformWithConfiguration(
                    number(args[0], name).toInt(), number(args[1], name).toInt(), number(args[2], name).toInt(),
                    units.forArgument("unit", args[3]))
            }
            "setAutoSizeTextTypeUniformWithPresetSizes" -> {
                val sizes = args.getOrNull(0) as? List<*> ?: throw NacreTypeError("$name: sizes must be an array of numbers")
                tv.setAutoSizeTextTypeUniformWithPresetSizes(
                    sizes.map { number(it, name).toInt() }.toIntArray(),
                    units.forArgument("unit", args.getOrNull(1)))
            }
            "setShadowLayer" -> {
                if (args.size < 4) throw NacreTypeError("$name: expected 4 arguments")
                tv.setShadowLayer(number(args[0], name).toFloat(), number(args[1], name).toFloat(),
                                  number(args[2], name).toFloat(), color(args[3], name))
            }
            else -> return null
        }
        return "null"
    }

    // Reading typeface: returns a native object, so it goes through the object-returning method
    // channel
    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? =
        if (target is TextView && name == "getTypeface") target.typeface else NOT_MINE

    // ---- Class-level members of Typeface ----

    override fun classObject(className: String, name: String): Any? {
        if (className != "Typeface") return NOT_MINE
        return when (name) {
            "DEFAULT" -> Typeface.DEFAULT
            "DEFAULT_BOLD" -> Typeface.DEFAULT_BOLD
            "SANS_SERIF" -> Typeface.SANS_SERIF
            "SERIF" -> Typeface.SERIF
            "MONOSPACE" -> Typeface.MONOSPACE
            else -> NOT_MINE
        }
    }

    override fun classCallObject(className: String, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (className != "Typeface") return NOT_MINE
        return when (name) {
            "create" -> {
                val family = objects.getOrNull(0) as? Typeface
                when {
                    family != null && args.size >= 3 ->
                        Typeface.create(family, number(args[1], name).toInt(), bool(args[2], name))
                    family != null -> Typeface.create(family, styles.forArgument("style", args.getOrNull(1)))
                    args.size >= 3 -> throw NacreTypeError("Typeface.create(family, weight, italic): family must be a Typeface")
                    else -> Typeface.create(args.getOrNull(0) as? String,
                                            styles.forArgument("style", args.getOrNull(1)))
                }
            }
            "defaultFromStyle" -> Typeface.defaultFromStyle(styles.forArgument("style", args.getOrNull(0)))
            "createFromAsset" -> {
                val path = args.getOrNull(0) as? String ?: throw NacreTypeError("createFromAsset: path must be a string")
                Typeface.createFromAsset(host.activity.assets, "$PROJECT_ASSETS/$path")
            }
            else -> NOT_MINE
        }
    }

    companion object {
        // Location of the project's assets/ in the package (the development host shell puts them
        // here, see android/shell/build.gradle.kts)
        const val PROJECT_ASSETS = "app"
    }
}
