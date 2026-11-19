// Locales: NSLocale. The system's preferred languages, the user's region settings, and a
// locale's formats (currency, decimal separator, quotation marks…). When region settings change,
// application dispatches localechange.

/** The writing direction of characters or lines. */
type NSLocaleLanguageDirection = 'unknown' | 'leftToRight' | 'rightToLeft' | 'topToBottom' | 'bottomToTop';

/**
 * A locale: language, script, country or region, and the formats that go with it.
 *
 * ```js
 * const locale = NSLocale.currentLocale;
 * console.log(locale.regionCode, locale.currencyCode, locale.decimalSeparator);
 * ```
 */
declare class NSLocale extends NSObject {
  /**
   * Creates a locale from a locale identifier, such as `'de_DE'` or `'zh_Hans_CN'`. The `'en-US'`
   * form is also accepted.
   */
  constructor(localeIdentifier: string);

  /** Same as `new NSLocale(localeIdentifier)`. */
  static localeWithLocaleIdentifier(localeIdentifier: string): NSLocale;

  /**
   * The languages the user ordered in system Settings, such as `['zh-Hans-CN', 'en-US']`. Not the
   * language the app is actually using.
   */
  static readonly preferredLanguages: readonly string[];
  /**
   * The user's region settings at this moment. The value as of the read; it does not follow later
   * changes the user makes.
   */
  static readonly currentLocale: NSLocale;
  /** The user's region settings; it follows changes the user makes. */
  static readonly autoupdatingCurrentLocale: NSLocale;
  /** The generic locale that belongs to no language or region. */
  static readonly systemLocale: NSLocale;
  /** Every locale identifier the system recognizes. */
  static readonly availableLocaleIdentifiers: readonly string[];
  /** ISO 639 language codes. */
  static readonly ISOLanguageCodes: readonly string[];
  /** ISO 3166 country and region codes. */
  static readonly ISOCountryCodes: readonly string[];
  /** ISO 4217 currency codes. */
  static readonly ISOCurrencyCodes: readonly string[];
  /** Commonly used currency codes. */
  static readonly commonISOCurrencyCodes: readonly string[];

  /** Converts a locale identifier to its canonical form. */
  static canonicalLocaleIdentifierFromString(string: string): string;
  /** Converts a language identifier to its canonical form: `'en_US'` → `'en-US'`. */
  static canonicalLanguageIdentifierFromString(string: string): string;
  /** Which direction a language's characters run within a line. */
  static characterDirectionForLanguage(isoLangCode: string): NSLocaleLanguageDirection;
  /** Which direction a language's lines are laid out. */
  static lineDirectionForLanguage(isoLangCode: string): NSLocaleLanguageDirection;

  /** The locale identifier, such as `'de_DE'`. */
  readonly localeIdentifier: string;
  /** The language code, such as `'de'`. */
  readonly languageCode: string;
  /** The language identifier. */
  readonly languageIdentifier: string;
  /** The country or region code, such as `'DE'`. `null` when the identifier has no region. */
  readonly regionCode: string | null;
  /**
   * The script code, such as `'Hant'`. `null` when the identifier has none, or has the language's
   * default script (such as `Hans` for Chinese).
   */
  readonly scriptCode: string | null;
  /** The variant code, such as `'POSIX'`. `null` when there is none. */
  readonly variantCode: string | null;
  /** The calendar, such as `'gregorian'`. */
  readonly calendarIdentifier: string;
  /**
   * The collation, such as `'phonebook'`. Measured to be `'standard'` when the identifier does not
   * specify one.
   */
  readonly collationIdentifier: string | null;
  /** The identifier used for collation. */
  readonly collatorIdentifier: string;
  /** Uses the metric system. */
  readonly usesMetricSystem: boolean;
  /** The decimal separator. */
  readonly decimalSeparator: string;
  /** The thousands separator. */
  readonly groupingSeparator: string;
  /** The currency symbol, such as `'€'`. */
  readonly currencySymbol: string;
  /** The currency code, such as `'EUR'`. `null` when there is none. */
  readonly currencyCode: string | null;
  readonly quotationBeginDelimiter: string;
  readonly quotationEndDelimiter: string;
  readonly alternateQuotationBeginDelimiter: string;
  readonly alternateQuotationEndDelimiter: string;

  /** The name of a locale identifier in this locale's language: `'fr_FR'` → `'French (France)'`. */
  localizedStringForLocaleIdentifier(localeIdentifier: string): string;
  localizedStringForLanguageCode(languageCode: string): string | null;
  localizedStringForCountryCode(countryCode: string): string | null;
  localizedStringForScriptCode(scriptCode: string): string | null;
  localizedStringForVariantCode(variantCode: string): string | null;
  localizedStringForCalendarIdentifier(calendarIdentifier: string): string | null;
  localizedStringForCollationIdentifier(collationIdentifier: string): string | null;
  localizedStringForCurrencyCode(currencyCode: string): string | null;
  localizedStringForCollatorIdentifier(collatorIdentifier: string): string | null;
}
