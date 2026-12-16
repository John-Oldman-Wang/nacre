// The native half of Intl (core/builtin/parts/26-intl.js and 27-intl-date.js call in here through
// the "call class method" channel; the class name NacreIntl is only an address on the bridge).
// Conventions follow iOS's NacreIntl.mm, NacreIntlDate.mm and NacreIntlNumber.swift: how options
// are read, defaults and which errors are thrown all live on the JS side, and what arrives here is
// already parsed and validated.
//
// Everything uses Android's built-in ICU (android.icu). Intl in web pages (V8) is also ICU
// underneath, so unlike iOS there is no need to patch differences on top of the system's formatting
// APIs: grouping always / min2, hour digits and the like are already in ICU. The ICU version is not
// necessarily the same as Chrome's, so locale data may differ slightly.
package nacre.runtime

import android.icu.number.IntegerWidth
import android.icu.number.LocalizedNumberFormatter
import android.icu.number.Notation
import android.icu.number.NumberFormatter
import android.icu.number.Precision
import android.icu.number.Scale
import android.icu.text.DateFormat
import android.icu.text.DateIntervalFormat
import android.icu.text.DateTimePatternGenerator
import android.icu.text.Normalizer2
import android.icu.text.NumberingSystem
import android.icu.text.PluralRules
import android.icu.text.SimpleDateFormat
import android.icu.util.Currency
import android.icu.util.DateInterval
import android.icu.util.GregorianCalendar
import android.icu.util.MeasureUnit
import android.icu.util.TimeZone
import android.icu.util.ULocale
import android.os.LocaleList
import org.json.JSONArray
import org.json.JSONObject
import java.math.BigDecimal
import java.math.RoundingMode
import java.util.Date

internal object NacreIntl {

    // Returns JSON text. Bad arguments throw NacreTypeError (TypeError on the JS side)
    fun call(name: String, args: List<*>): String = when (name) {
        "formatNumber:" -> JSONObject.quote(formatNumber(args))
        "numberFormat:" -> numberFormat(args).toString()
        "pluralRules:" -> pluralRules(args)
        "selectPlural:" -> JSONObject.quote(selectPlural(args))
        "currencyDigits:" -> currencyDigits(text(args, 0, name)).toString()
        "localeInfo" -> localeInfo()
        "numberingSystem:" -> JSONObject.quote(NumberingSystem.getInstance(locale(text(args, 0, name))).name)
        "normalize:" -> JSONObject.quote(normalize(text(args, 0, name), text(args, 1, name)))
        "formatDate:" -> JSONObject.quote(plainSpaces(dateFormat(args, name).formatter.format(date(args, 1, name))))
        "formatDateParts:" -> formatDateParts(dateFormat(args, name), date(args, 1, name))
        "formatDateRange:" -> JSONObject.quote(formatDateRange(args))
        "dateFormatter:" -> dateFormatter(args).toString()
        "datePattern:" -> JSONObject.quote(datePattern(args))
        "dateTemplate:" -> JSONObject.quote(
            DateTimePatternGenerator.getInstance(locale(text(args, 0, name))).getBestPattern(text(args, 1, name)))
        "hourDigits:" -> hourDigits(text(args, 0, name), text(args, 1, name)).toString()
        "timeZone:" -> canonicalTimeZone(args.getOrNull(0) as? String)?.let(JSONObject::quote) ?: "null"
        "defaultTimeZone" -> JSONObject.quote(java.util.TimeZone.getDefault().id ?: "UTC")
        "calendar:" -> JSONObject.quote(calendar(text(args, 0, name)))
        else -> throw NacreTypeError("NacreIntl has no class method $name")
    }

    private fun text(args: List<*>, i: Int, where: String): String =
        args.getOrNull(i) as? String ?: throw NacreTypeError("$where: argument ${i + 1} must be a string")

    // "BCP 47 tag + ICU keywords after @" (zh-CN@calendar=chinese;hours=h12) -> ULocale
    private fun locale(id: String): ULocale {
        val at = id.indexOf('@')
        var locale = ULocale.forLanguageTag(if (at < 0) id else id.substring(0, at))
        if (at >= 0) {
            for (pair in id.substring(at + 1).split(';')) {
                val eq = pair.indexOf('=')
                if (eq > 0) locale = locale.setKeywordValue(pair.substring(0, eq), pair.substring(eq + 1))
            }
        }
        return locale
    }

    // ---- Locales ----

    // Default locale: the system's preferred language, followed as is, only written in a shorter
    // form (the script part is dropped when the language and region already imply it: zh-Hans-CN ->
    // zh-CN). Like iOS, this deliberately does not follow the web's anti-fingerprinting reduction
    private fun defaultLocale(): String {
        val preferred = LocaleList.getDefault().get(0) ?: return "en-US"
        val full = ULocale.forLocale(preferred)
        val language = full.language.ifEmpty { return "en-US" }
        val region = full.country
        val script = full.script
        val short = if (region.isEmpty()) language else "$language-$region"
        if (script.isEmpty()) return short
        val implied = ULocale.addLikelySubtags(ULocale.forLanguageTag(short)).script
        return if (implied == script) short
        else if (region.isEmpty()) "$language-$script" else "$language-$script-$region"
    }

    private fun localeInfo(): String {
        val available = LinkedHashSet<String>()
        for (l in ULocale.getAvailableLocales()) {
            val tag = l.toLanguageTag()
            if (tag == "und" || tag.contains("-x-")) continue
            available.add(tag)
            // For tags with a script, also add an alias without the script (zh-CN alongside
            // zh-Hans-CN); the web recognizes these too
            if (l.script.isNotEmpty() && l.country.isNotEmpty()) available.add("${l.language}-${l.country}")
        }
        return JSONObject()
            .put("defaultLocale", defaultLocale())
            .put("availableLocales", JSONArray(available.toList()))
            .put("numberingSystems", JSONArray(NumberingSystem.getAvailableNames().toList()))
            .toString()
    }

    // How many decimal places this currency uses by default (0 for yen, 2 for dollars). Unknown
    // ones use 2
    private fun currencyDigits(code: String): Int =
        runCatching { Currency.getInstance(code).defaultFractionDigits }.getOrDefault(2)

    // ---- Numbers ----

    private class NumberStyle(val formatter: LocalizedNumberFormatter, val zero: String, val negativeOnly: Boolean)
    private val numberFormats = ArrayList<NumberStyle>()
    private val numberIds = HashMap<String, Int>()

    // Builds a formatter from a set of parsed options and returns its id. The same set of options
    // is only built once
    private fun numberFormat(args: List<*>): Int {
        val key = args.getOrNull(0) as? String
        val o = args.getOrNull(1) as? Map<*, *>
        if (key == null || o == null) throw NacreTypeError("numberFormat needs a key and resolved options")
        numberIds[key]?.let { return it }
        val style = buildNumberStyle(o)
            ?: throw NacreTypeError("these number format options are not supported by this runtime")
        numberFormats.add(style)
        numberIds[key] = numberFormats.size - 1
        return numberFormats.size - 1
    }

    private fun Map<*, *>.int(key: String): Int? = (this[key] as? Double)?.toInt()

    private fun roundingModeFrom(name: Any?): RoundingMode? = when (name) {
        "halfExpand" -> RoundingMode.HALF_UP
        "halfEven" -> RoundingMode.HALF_EVEN
        "trunc" -> RoundingMode.DOWN
        "expand" -> RoundingMode.UP
        "ceil" -> RoundingMode.CEILING
        "floor" -> RoundingMode.FLOOR
        else -> null
    }

    private fun configurePrecision(
        initial: LocalizedNumberFormatter,
        o: Map<*, *>,
        minInteger: Int,
    ): LocalizedNumberFormatter? {
        val step = o.int("roundingIncrement") ?: 1
        return when (o["precision"]) {
            "fraction" -> {
                val low = o.int("minimumFractionDigits") ?: return null
                val high = o.int("maximumFractionDigits") ?: return null
                if (low > high) return null
                initial.precision(if (step == 1) Precision.minMaxFraction(low, high)
                                  else Precision.increment(BigDecimal.valueOf(step.toLong(), high)))
            }
            "significant" -> {
                val low = o.int("minimumSignificantDigits") ?: return null
                val high = o.int("maximumSignificantDigits") ?: return null
                if (low > high || minInteger != 1) return null
                initial.precision(Precision.minMaxSignificantDigits(low, high))
            }
            "default" -> initial
            else -> null
        }
    }

    private fun buildNumberStyle(o: Map<*, *>): NumberStyle? {
        val tag = o["locale"] as? String ?: return null
        var loc = ULocale.forLanguageTag(tag)
        (o["numbers"] as? String)?.let { loc = loc.setKeywordValue("numbers", it) }
        var f: LocalizedNumberFormatter = NumberFormatter.withLocale(loc)

        val mode = roundingModeFrom(o["roundingMode"]) ?: return null
        f = f.roundingMode(mode)

        val minInteger = o.int("minimumIntegerDigits") ?: 1
        f = f.integerWidth(IntegerWidth.zeroFillTo(minInteger))
        f = configurePrecision(f, o, minInteger) ?: return null

        f = f.grouping(when (o["useGrouping"]) {
            false -> NumberFormatter.GroupingStrategy.OFF
            "always" -> NumberFormatter.GroupingStrategy.ON_ALIGNED
            "min2" -> NumberFormatter.GroupingStrategy.MIN2
            "auto", true, null -> NumberFormatter.GroupingStrategy.AUTO
            else -> return null
        })

        f = f.notation(when (o["notation"]) {
            "standard" -> Notation.simple()
            "compact" -> Notation.compactShort()
            "scientific" -> Notation.scientific()
            else -> return null
        })

        val accounting = o["currencySign"] == "accounting"
        val sign = o["signDisplay"]
        val negativeOnly = sign == "negative"
        f = f.sign(when (sign) {
            "auto", "negative" -> if (accounting) NumberFormatter.SignDisplay.ACCOUNTING else NumberFormatter.SignDisplay.AUTO
            "always" -> if (accounting) NumberFormatter.SignDisplay.ACCOUNTING_ALWAYS else NumberFormatter.SignDisplay.ALWAYS
            "exceptZero" -> if (accounting) NumberFormatter.SignDisplay.ACCOUNTING_EXCEPT_ZERO
                            else NumberFormatter.SignDisplay.EXCEPT_ZERO
            "never" -> NumberFormatter.SignDisplay.NEVER
            else -> return null
        })

        when (o["style"]) {
            "decimal" -> Unit
            "percent" -> f = f.unit(MeasureUnit.PERCENT).scale(Scale.powerOfTen(2))
            "currency" -> {
                val code = o["currency"] as? String ?: return null
                f = f.unit(Currency.getInstance(code)).unitWidth(when (o["currencyDisplay"]) {
                    "symbol" -> NumberFormatter.UnitWidth.SHORT
                    "code" -> NumberFormatter.UnitWidth.ISO_CODE
                    "name" -> NumberFormatter.UnitWidth.FULL_NAME
                    "narrowSymbol" -> NumberFormatter.UnitWidth.NARROW
                    else -> return null
                })
            }
            else -> return null
        }
        return NumberStyle(f, f.format(0).toString(), negativeOnly)
    }

    // value is "d:<number>" (a double) or "n:<decimal digit string>" (an exact decimal)
    private fun formatNumber(args: List<*>): String {
        val id = (args.getOrNull(0) as? Double)?.toInt()
        val encoded = args.getOrNull(1) as? String
        if (id == null || encoded == null) throw NacreTypeError("formatNumber needs a formatter id and an encoded value")
        val style = numberFormats.getOrNull(id) ?: throw NacreTypeError("formatNumber: unknown formatter")
        val body = encoded.substring(2)
        val value: Number = when {
            encoded.startsWith("n:") -> runCatching { BigDecimal(body) }.getOrNull()
            encoded.startsWith("d:") -> body.toDoubleOrNull()
            else -> null
        } ?: throw NacreTypeError("this value cannot be formatted with these options")
        val text = style.formatter.format(value).toString()
        // signDisplay: negative (only in newer ICU versions, not in Android 11's) - same as auto,
        // except that a negative number whose result is zero gets no minus sign. "Result is zero":
        // with the minus sign removed it is the same as zero formatted
        if (style.negativeOnly && isNegative(value)) {
            val flipped = style.formatter.format(negate(value)).toString()
            if (flipped == style.zero) return flipped
        }
        return text
    }

    private fun isNegative(v: Number) = when (v) {
        is BigDecimal -> v.signum() < 0
        else -> v.toDouble().let { it < 0 || (it == 0.0 && 1.0 / it < 0) }
    }
    private fun negate(v: Number): Number = if (v is BigDecimal) v.negate() else -v.toDouble()

    private class PluralStyle(val rules: PluralRules, val formatter: LocalizedNumberFormatter)
    private val pluralFormats = ArrayList<PluralStyle>()
    private val pluralIds = HashMap<String, Pair<Int, List<String>>>()
    private val pluralCategoryOrder = listOf("zero", "one", "two", "few", "many", "other")

    private fun pluralRules(args: List<*>): String {
        val key = args.getOrNull(0) as? String
        val o = args.getOrNull(1) as? Map<*, *>
        if (key == null || o == null) throw NacreTypeError("pluralRules needs a key and resolved options")
        pluralIds[key]?.let { (id, cats) ->
            return JSONObject().put("id", id).put("categories", JSONArray(cats)).toString()
        }
        val tag = o["locale"] as? String ?: throw NacreTypeError("these plural rules options are not supported")
        val type = when (o["type"]) {
            "cardinal" -> PluralRules.PluralType.CARDINAL
            "ordinal" -> PluralRules.PluralType.ORDINAL
            else -> throw NacreTypeError("these plural rules options are not supported")
        }
        val mode = roundingModeFrom(o["roundingMode"])
            ?: throw NacreTypeError("these plural rules options are not supported")
        val minInteger = o.int("minimumIntegerDigits") ?: 1
        var f: LocalizedNumberFormatter = NumberFormatter.withLocale(ULocale.ENGLISH)
            .roundingMode(mode)
            .integerWidth(IntegerWidth.zeroFillTo(minInteger))
            .grouping(NumberFormatter.GroupingStrategy.OFF)
            .sign(NumberFormatter.SignDisplay.NEVER)
        f = configurePrecision(f, o, minInteger)
            ?: throw NacreTypeError("these plural rules options are not supported")

        val rules = PluralRules.forLocale(locale(tag), type)
        val keywords = rules.keywords
        val cats = pluralCategoryOrder.filter { it in keywords }
        val id = pluralFormats.size
        pluralFormats.add(PluralStyle(rules, f))
        pluralIds[key] = id to cats
        return JSONObject().put("id", id).put("categories", JSONArray(cats)).toString()
    }

    private fun selectPlural(args: List<*>): String {
        val id = (args.getOrNull(0) as? Double)?.toInt()
        val encoded = args.getOrNull(1) as? String
        if (id == null || encoded == null) throw NacreTypeError("selectPlural needs a rule id and an encoded value")
        val style = pluralFormats.getOrNull(id) ?: throw NacreTypeError("selectPlural: unknown rule id")
        if (!encoded.startsWith("d:")) throw NacreTypeError("selectPlural needs a double value")
        val value = encoded.substring(2).toDoubleOrNull()
            ?: throw NacreTypeError("selectPlural: invalid number")
        return style.rules.select(style.formatter.format(value))
    }

    // ---- String.prototype.normalize ----

    private fun normalize(text: String, form: String): String {
        val n = when (form) {
            "NFC" -> Normalizer2.getNFCInstance()
            "NFD" -> Normalizer2.getNFDInstance()
            "NFKC" -> Normalizer2.getNFKCInstance()
            "NFKD" -> Normalizer2.getNFKDInstance()
            else -> throw NacreTypeError("normalize needs one of NFC, NFD, NFKC, NFKD")
        }
        return n.normalize(text)
    }

    // ---- Dates ----

    private class DateStyle(val formatter: SimpleDateFormat, val locale: ULocale, val zone: TimeZone) {
        var pieces: List<Pair<String, Any>>? = null   // field -> a formatter that formats only that field; literal -> string
        val intervals = HashMap<String, DateIntervalFormat>()
    }
    private val dateFormats = ArrayList<DateStyle>()
    private val dateIds = HashMap<String, Int>()

    // JS's Date uses the proleptic Gregorian calendar (extended back indefinitely). ICU's Gregorian
    // calendar switches to Julian in 1582 by default, and without changing that, dates before then
    // would be off by ten-odd days
    private fun makeFormatter(locale: ULocale, zone: TimeZone, pattern: String): SimpleDateFormat {
        val f = SimpleDateFormat(pattern, locale)
        f.timeZone = zone
        val cal = f.calendar
        if (cal is GregorianCalendar) cal.gregorianChange = Date(Long.MIN_VALUE)
        return f
    }

    // The narrow no-break space (U+202F) and thin space (U+2009) between the time and AM/PM are
    // replaced with ordinary spaces: lots of existing code parses with ordinary spaces, and all
    // three browser engines do this
    private fun plainSpaces(text: String) = text.replace(' ', ' ').replace(' ', ' ')

    private fun date(args: List<*>, i: Int, where: String): Date =
        Date((args.getOrNull(i) as? Double ?: throw NacreTypeError("$where needs a time value")).toLong())

    private fun dateFormat(args: List<*>, where: String): DateStyle {
        val id = (args.getOrNull(0) as? Double)?.toInt()
        return id?.let(dateFormats::getOrNull) ?: throw NacreTypeError("$where needs a formatter id")
    }

    // A name or an offset in seconds -> time zone
    private fun zoneFrom(value: Any?): TimeZone? = when (value) {
        is Double -> {
            val seconds = value.toInt()
            val abs = kotlin.math.abs(seconds)
            TimeZone.getTimeZone(String.format(java.util.Locale.ROOT, "GMT%s%02d:%02d",
                                               if (seconds < 0) "-" else "+", abs / 3600, abs % 3600 / 60))
        }
        // "UTC" must be written as UTC / Coordinated Universal Time, same as the web
        "UTC" -> TimeZone.getTimeZone("Etc/UTC")
        is String -> TimeZone.getTimeZone(value).takeIf { it.id != TimeZone.UNKNOWN_ZONE_ID }
        else -> null
    }

    private fun dateFormatter(args: List<*>): Int {
        val key = args.getOrNull(0) as? String
        val spec = args.getOrNull(1) as? Map<*, *>
        val localeId = spec?.get("locale") as? String
        val pattern = spec?.get("pattern") as? String
        val zone = zoneFrom(spec?.get("timeZone"))
        if (key == null || localeId == null || pattern == null || zone == null) {
            throw NacreTypeError("dateFormatter needs a key and { locale, pattern, timeZone }")
        }
        dateIds[key]?.let { return it }
        val loc = locale(localeId)
        dateFormats.add(DateStyle(makeFormatter(loc, zone, pattern), loc, zone))
        dateIds[key] = dateFormats.size - 1
        return dateFormats.size - 1
    }

    // Given piece by piece: [[field, text], ...]; entries whose field is an empty string are
    // literal text. Each field is formatted separately and then joined, same as iOS
    private fun formatDateParts(style: DateStyle, at: Date): String {
        val pieces = style.pieces ?: tokenize(style.formatter.toPattern()).map { (field, literal) ->
            if (field.isEmpty()) field to literal as Any
            else field to makeFormatter(style.locale, style.zone, field) as Any
        }.also { style.pieces = it }
        val out = JSONArray()
        for ((field, value) in pieces) {
            val text = if (field.isEmpty()) value as String else (value as SimpleDateFormat).format(at)
            out.put(JSONArray().put(field).put(plainSpaces(text)))
        }
        return out.toString()
    }

    // Splits a pattern into fields and literals. The rules are ICU's: a run of the same letter in
    // A-Z a-z is one field; text inside single quotes is literal; two consecutive single quotes are
    // one literal quote
    private fun tokenize(pattern: String): List<Pair<String, String>> {
        val out = ArrayList<Pair<String, String>>()
        val literal = StringBuilder()
        fun flush() {
            if (literal.isNotEmpty()) { out.add("" to literal.toString()); literal.setLength(0) }
        }
        var i = 0
        val n = pattern.length
        while (i < n) {
            val c = pattern[i]
            if (c == '\'') {
                if (i + 1 < n && pattern[i + 1] == '\'') { literal.append('\''); i += 2; continue }
                i++
                while (i < n) {
                    val d = pattern[i]
                    if (d == '\'') {
                        if (i + 1 < n && pattern[i + 1] == '\'') { literal.append('\''); i += 2; continue }
                        i++
                        break
                    }
                    literal.append(d)
                    i++
                }
                continue
            }
            if (c in 'a'..'z' || c in 'A'..'Z') {
                var j = i
                while (j < n && pattern[j] == c) j++
                flush()
                out.add(pattern.substring(i, j) to "")
                i = j
                continue
            }
            literal.append(c)
            i++
        }
        flush()
        return out
    }

    // A date range. Arguments: formatter id, skeleton, hour cycle (null if none), start and end in
    // milliseconds
    private fun formatDateRange(args: List<*>): String {
        val style = dateFormat(args, "formatDateRange")
        val skeleton = args.getOrNull(1) as? String
            ?: throw NacreTypeError("formatDateRange needs a formatter id, a skeleton and two time values")
        val hourCycle = args.getOrNull(2) as? String
        val start = date(args, 3, "formatDateRange")
        val end = date(args, 4, "formatDateRange")
        if (start == end) return plainSpaces(style.formatter.format(start))
        val loc = if (hourCycle == null) style.locale else style.locale.setKeywordValue("hours", hourCycle)
        val interval = style.intervals.getOrPut(skeleton) {
            DateIntervalFormat.getInstance(skeleton, loc).also { it.timeZone = style.zone }
        }
        var text = interval.format(DateInterval(start.time, end.time))
        // When both ends are the same at this skeleton's granularity (same day, same month), the
        // interval formatter returns a single date, written with the skeleton's own pattern; the
        // web then writes it with our pattern instead. Same detection as iOS
        val own = DateTimePatternGenerator.getInstance(loc).getBestPattern(skeleton)
        val single = makeFormatter(loc, style.zone, own).format(start)
        if (text == single) text = style.formatter.format(start)
        return plainSpaces(text)
    }

    // The pattern for dateStyle / timeStyle. Arguments: locale identifier, the two styles (null if
    // absent)
    private fun datePattern(args: List<*>): String {
        val loc = locale(text(args, 0, "datePattern"))
        fun style(v: Any?) = when (v) {
            "full" -> DateFormat.FULL
            "long" -> DateFormat.LONG
            "medium" -> DateFormat.MEDIUM
            "short" -> DateFormat.SHORT
            else -> -1
        }
        val dateStyle = style(args.getOrNull(1))
        val timeStyle = style(args.getOrNull(2))
        val format = when {
            dateStyle >= 0 && timeStyle >= 0 -> DateFormat.getDateTimeInstance(dateStyle, timeStyle, loc)
            dateStyle >= 0 -> DateFormat.getDateInstance(dateStyle, loc)
            timeStyle >= 0 -> DateFormat.getTimeInstance(timeStyle, loc)
            else -> return ""
        }
        return (format as? SimpleDateFormat)?.toPattern() ?: ""
    }

    // One or two hour digits: ask ICU once for a pattern with the options the web uses (hour digits
    // as requested), and count the characters in the hour segment. Returns 0 when there is no hour
    // field
    private fun hourDigits(skeleton: String, localeId: String): Int {
        if (skeleton.none { it in "jhHkK" }) return 0
        val pattern = DateTimePatternGenerator.getInstance(locale(localeId))
            .getBestPattern(skeleton, DateTimePatternGenerator.MATCH_HOUR_FIELD_LENGTH)
        for ((field, _) in tokenize(pattern)) {
            if (field.isNotEmpty() && field[0] in "hHkK") return field.length
        }
        return 0
    }

    // Whether a time zone name is recognized. Returns the canonical name, or null if not
    // recognized. The standard requires IANA names, case-insensitive; ICU also accepts a set of
    // abbreviations that are not IANA names (PST) and forms like GMT+8, which the web rejects, so
    // they are blocked
    private val zoneNames: Map<String, String> by lazy {
        TimeZone.getAvailableIDs().associateBy { it.lowercase() }
    }
    private val realAbbreviations = setOf("CET", "EET", "EST", "GMT", "HST", "MST", "UTC", "WET")

    private fun canonicalTimeZone(name: String?): String? {
        if (name == null) return null
        val upper = name.uppercase()
        if ((upper.startsWith("GMT") || upper.startsWith("UTC")) && name.length > 3) return null
        val hit = zoneNames[name.lowercase()] ?: return null
        if (hit.length == 3 && hit.all { it.isUpperCase() } && hit !in realAbbreviations) return null
        return hit
    }

    // Which calendar this locale uses by default (Buddhist in Thailand). Only these few ICU names
    // differ from the standard's names
    private fun calendar(localeId: String): String {
        val type = android.icu.util.Calendar.getInstance(locale(localeId)).type
        return when (type) {
            "gregorian" -> "gregory"
            "ethiopic-amete-alem" -> "ethioaa"
            else -> type
        }
    }
}
