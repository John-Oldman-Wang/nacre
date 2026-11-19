// Locale: NSLocale. The system's preferred languages, the user's region settings, and the formats
// of a locale.
// The notification that region settings changed is localechange on application, not here.
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    constructNative,
    defineNativeClass,
    nativeCall,
    nativeClassCall,
    nativeClassCallValue,
    nativeClassObject,
    nativeGet,
    requireNative,
    toText,
  } = ctx;

  defineNativeClass('NSLocale', class NSLocale extends NSObject {
    // The locale identifier isn't nullable: undefined and null become the empty string (per the
    // conversion rules for string arguments)
    constructor(localeIdentifier) {
      super();
      constructNative(this, new.target, 'NSLocale', [toText(localeIdentifier)]);
    }

    static localeWithLocaleIdentifier(localeIdentifier) {
      return nativeClassCall('NSLocale', 'localeWithLocaleIdentifier:', [toText(localeIdentifier)]);
    }

    // The user's settings. currentLocale is the value at the moment of reading;
    // autoupdatingCurrentLocale follows the settings as they change
    static get currentLocale() { return nativeClassObject('NSLocale', 'currentLocale'); }
    static get autoupdatingCurrentLocale() { return nativeClassObject('NSLocale', 'autoupdatingCurrentLocale'); }
    static get systemLocale() { return nativeClassObject('NSLocale', 'systemLocale'); }

    // A class property holding an array of strings. Every read gives a new array
    static get preferredLanguages() { return nativeClassCallValue('NSLocale', 'preferredLanguages', []); }
    static get availableLocaleIdentifiers() { return nativeClassCallValue('NSLocale', 'availableLocaleIdentifiers', []); }
    static get ISOLanguageCodes() { return nativeClassCallValue('NSLocale', 'ISOLanguageCodes', []); }
    static get ISOCountryCodes() { return nativeClassCallValue('NSLocale', 'ISOCountryCodes', []); }
    static get ISOCurrencyCodes() { return nativeClassCallValue('NSLocale', 'ISOCurrencyCodes', []); }
    static get commonISOCurrencyCodes() { return nativeClassCallValue('NSLocale', 'commonISOCurrencyCodes', []); }

    static canonicalLocaleIdentifierFromString(string) {
      return nativeClassCallValue('NSLocale', 'canonicalLocaleIdentifierFromString:', [toText(string)]);
    }
    static canonicalLanguageIdentifierFromString(string) {
      return nativeClassCallValue('NSLocale', 'canonicalLanguageIdentifierFromString:', [toText(string)]);
    }
    static characterDirectionForLanguage(isoLangCode) {
      return nativeClassCallValue('NSLocale', 'characterDirectionForLanguage:', [toText(isoLangCode)]);
    }
    static lineDirectionForLanguage(isoLangCode) {
      return nativeClassCallValue('NSLocale', 'lineDirectionForLanguage:', [toText(isoLangCode)]);
    }

    // All read-only. The nullable ones (regionCode, scriptCode, variantCode, collationIdentifier,
    // currencyCode) are null when absent
    get localeIdentifier() { requireNative(this, 'localeIdentifier'); return nativeGet(this, 'localeIdentifier'); }
    get languageCode() { requireNative(this, 'languageCode'); return nativeGet(this, 'languageCode'); }
    get languageIdentifier() { requireNative(this, 'languageIdentifier'); return nativeGet(this, 'languageIdentifier'); }
    get regionCode() { requireNative(this, 'regionCode'); return nativeGet(this, 'regionCode'); }
    get scriptCode() { requireNative(this, 'scriptCode'); return nativeGet(this, 'scriptCode'); }
    get variantCode() { requireNative(this, 'variantCode'); return nativeGet(this, 'variantCode'); }
    get calendarIdentifier() { requireNative(this, 'calendarIdentifier'); return nativeGet(this, 'calendarIdentifier'); }
    get collationIdentifier() { requireNative(this, 'collationIdentifier'); return nativeGet(this, 'collationIdentifier'); }
    get collatorIdentifier() { requireNative(this, 'collatorIdentifier'); return nativeGet(this, 'collatorIdentifier'); }
    get usesMetricSystem() { requireNative(this, 'usesMetricSystem'); return nativeGet(this, 'usesMetricSystem'); }
    get decimalSeparator() { requireNative(this, 'decimalSeparator'); return nativeGet(this, 'decimalSeparator'); }
    get groupingSeparator() { requireNative(this, 'groupingSeparator'); return nativeGet(this, 'groupingSeparator'); }
    get currencySymbol() { requireNative(this, 'currencySymbol'); return nativeGet(this, 'currencySymbol'); }
    get currencyCode() { requireNative(this, 'currencyCode'); return nativeGet(this, 'currencyCode'); }
    get quotationBeginDelimiter() { requireNative(this, 'quotationBeginDelimiter'); return nativeGet(this, 'quotationBeginDelimiter'); }
    get quotationEndDelimiter() { requireNative(this, 'quotationEndDelimiter'); return nativeGet(this, 'quotationEndDelimiter'); }
    get alternateQuotationBeginDelimiter() { requireNative(this, 'alternateQuotationBeginDelimiter'); return nativeGet(this, 'alternateQuotationBeginDelimiter'); }
    get alternateQuotationEndDelimiter() { requireNative(this, 'alternateQuotationEndDelimiter'); return nativeGet(this, 'alternateQuotationEndDelimiter'); }

    // Translates a code into its name in this locale's language. The argument is converted as a
    // string
    localizedStringForLocaleIdentifier(localeIdentifier) {
      return nativeCall(this, 'localizedStringForLocaleIdentifier:', [toText(localeIdentifier)]);
    }
    localizedStringForLanguageCode(languageCode) {
      return nativeCall(this, 'localizedStringForLanguageCode:', [toText(languageCode)]);
    }
    localizedStringForCountryCode(countryCode) {
      return nativeCall(this, 'localizedStringForCountryCode:', [toText(countryCode)]);
    }
    localizedStringForScriptCode(scriptCode) {
      return nativeCall(this, 'localizedStringForScriptCode:', [toText(scriptCode)]);
    }
    localizedStringForVariantCode(variantCode) {
      return nativeCall(this, 'localizedStringForVariantCode:', [toText(variantCode)]);
    }
    localizedStringForCalendarIdentifier(calendarIdentifier) {
      return nativeCall(this, 'localizedStringForCalendarIdentifier:', [toText(calendarIdentifier)]);
    }
    localizedStringForCollationIdentifier(collationIdentifier) {
      return nativeCall(this, 'localizedStringForCollationIdentifier:', [toText(collationIdentifier)]);
    }
    localizedStringForCurrencyCode(currencyCode) {
      return nativeCall(this, 'localizedStringForCurrencyCode:', [toText(currencyCode)]);
    }
    localizedStringForCollatorIdentifier(collatorIdentifier) {
      return nativeCall(this, 'localizedStringForCollatorIdentifier:', [toText(collatorIdentifier)]);
    }
  });
})
