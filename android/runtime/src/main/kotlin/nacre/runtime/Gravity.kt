// Gravity names <-> values, shared by several groups: TextView.gravity (TextDomain),
// LinearLayout.gravity, LayoutParams' gravity, setHorizontalGravity / setVerticalGravity
// (LayoutDomain).
//
// At most one name per direction, plus two clipping switches. The horizontal values are not single
// bits (LEFT = 3, START = 0x800003), so they are split as "one value per direction". Names that
// combine two directions, such as center and fill, are not accepted: reading always returns them
// split, so accepting them would make what is written differ from what is read. Read order:
// horizontal, vertical, clipping.
package nacre.runtime

import android.view.Gravity
import org.json.JSONObject

internal object Gravities {

    // Which names this position accepts: horizontal only, vertical only, or all (plus the two
    // clipping switches)
    enum class Axis { HORIZONTAL, VERTICAL, BOTH }

    // A misspelled name, or two names for the same direction. The caller converts it depending on
    // the position into NacreWarning (property) or NacreTypeError (argument); see forProperty /
    // forArgument
    class Problem(message: String) : Exception(message)

    private val horizontal = linkedMapOf(
        "left" to Gravity.LEFT, "right" to Gravity.RIGHT, "centerHorizontal" to Gravity.CENTER_HORIZONTAL,
        "fillHorizontal" to Gravity.FILL_HORIZONTAL, "start" to Gravity.START, "end" to Gravity.END,
    )
    private val vertical = linkedMapOf(
        "top" to Gravity.TOP, "bottom" to Gravity.BOTTOM, "centerVertical" to Gravity.CENTER_VERTICAL,
        "fillVertical" to Gravity.FILL_VERTICAL,
    )
    private val clip = linkedMapOf("clipHorizontal" to Gravity.CLIP_HORIZONTAL, "clipVertical" to Gravity.CLIP_VERTICAL)
    private val all = horizontal + vertical + clip

    // The name tables are handed to JS (JS catches misspelled names on the spot there, see
    // 32-text.js), checked per direction for "at most one per direction". Table names must be unique
    // across all domains, so only one domain can register them: currently TextDomain (the layout
    // group takes them directly when it needs them, without registering them again)
    val enums: Map<String, EnumTable<*>> = mapOf(
        "gravityHorizontal" to EnumTable(*horizontal.toList().toTypedArray()),
        "gravityVertical" to EnumTable(*vertical.toList().toTypedArray()),
        "gravityClip" to EnumTable(*clip.toList().toTypedArray()),
    )

    // Array of names -> value. Not an array, or a name that is not a string, throws NacreTypeError
    // (JS has already converted it; getting here means it was called wrongly); a misspelled name or
    // two for the same direction throws Problem
    fun parse(value: Any?, where: String, axis: Axis = Axis.BOTH): Int {
        val list = value as? List<*> ?: throw NacreTypeError("$where: expected an array of gravity names")
        val allowed = when (axis) {
            Axis.HORIZONTAL -> horizontal
            Axis.VERTICAL -> vertical
            Axis.BOTH -> all
        }
        var result = 0
        var h: String? = null
        var v: String? = null
        for (item in list) {
            val name = item as? String ?: throw NacreTypeError("$where: gravity names must be strings")
            val bits = allowed[name] ?: throw Problem(
                "$where has no value \"$name\"; expected one of: ${allowed.keys.joinToString(" / ")}")
            if (name in horizontal) {
                if (h != null && h != name) throw Problem(
                    "$where: ${JSONObject.quote(h)} and ${JSONObject.quote(name)} are both horizontal; " +
                        "give at most one per direction")
                h = name
            }
            if (name in vertical) {
                if (v != null && v != name) throw Problem(
                    "$where: ${JSONObject.quote(v)} and ${JSONObject.quote(name)} are both vertical; " +
                        "give at most one per direction")
                v = name
            }
            result = result or bits
        }
        return result
    }

    // For a property: a mistake logs a warning and the value stays the same
    fun forProperty(value: Any?, where: String, axis: Axis = Axis.BOTH): Int = try {
        parse(value, where, axis)
    } catch (e: Problem) {
        throw NacreWarning(e.message ?: "invalid gravity")
    }

    // Method arguments, constructor arguments: a mistake throws TypeError
    fun forArgument(value: Any?, where: String, axis: Axis = Axis.BOTH): Int = try {
        parse(value, where, axis)
    } catch (e: Problem) {
        throw NacreTypeError(e.message ?: "invalid gravity")
    }

    fun names(value: Int): List<String> {
        val out = ArrayList<String>()
        horizontal.entries.firstOrNull { it.value == (value and Gravity.RELATIVE_HORIZONTAL_GRAVITY_MASK) }?.let { out += it.key }
        vertical.entries.firstOrNull { it.value == (value and Gravity.VERTICAL_GRAVITY_MASK) }?.let { out += it.key }
        for ((name, bit) in clip) if ((value and bit) != 0) out += name
        return out
    }

    fun json(value: Int): String = names(value).joinToString(",", "[", "]") { JSONObject.quote(it) }
}
