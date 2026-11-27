// A table mapping integer constants (and Java enum values) <-> strings. The rule:
// drop the prefix, lowercase the first letter; the mapping between names and values lives only on
// the native side.
//
// Errors depend on the position: for a property it throws NacreWarning (JS logs a warning and the
// value stays the same); for method arguments and constructors it throws NacreTypeError. Both list
// all valid values, worded the same as iOS's EnumError.
package nacre.runtime

internal class EnumTable<T>(vararg entries: Pair<String, T>) {
    // Written in ascending order of value (the order in error messages is this order)
    private val entries = entries.toList()

    val choices: String get() = entries.joinToString(" / ") { it.first }

    // All names, in ascending order of value. Handed to JS at startup
    val names: List<String> get() = entries.map { it.first }

    // Reading: native value -> name. null if not in the table
    fun name(value: T): String? = entries.firstOrNull { it.second == value }?.first

    // For a property: unknown names log a warning and the value stays the same. The value itself
    // can be null (outlineProvider's 'none'), so entries are looked up by name, not judged by
    // whether the value is null
    fun forProperty(what: String, given: Any?): T =
        (entries.firstOrNull { it.first == given } ?: throw NacreWarning(message(what, given))).second

    // Method arguments, constructor arguments: unknown names throw TypeError
    fun forArgument(what: String, given: Any?): T =
        (entries.firstOrNull { it.first == given } ?: throw NacreTypeError(message(what, given))).second

    fun message(what: String, given: Any?): String {
        val shown = when (given) {
            is String -> "\"$given\""
            null -> "undefined"
            else -> given.toString()
        }
        return "$what has no value $shown; expected one of: $choices"
    }

}
