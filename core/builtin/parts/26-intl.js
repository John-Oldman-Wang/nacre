// Intl: locale-aware formatting. This part has NumberFormat; DateTimeFormat is in the next part
// (27-intl-date.js).
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
//
// The prebuilt V8 does not include ICU, so Intl does not exist at all, and the toLocaleString
// family silently ignores the locale and the options. This file adds it back following ECMA-402,
// split like this:
//
//   - This file: the part the standard specifies: how options are read, defaults, which errors are
//     thrown, what resolvedOptions looks like, how locale tags are parsed. All plain JS, no bridge.
//   - The native layer: "format this value into a string with this set of resolved options". The
//     data comes from the system.
//
// The bar is "identical, case by case, to Intl in a web page on the same device", and that is how
// the acceptance tests compare. Options the system's public interfaces cannot produce throw a
// RangeError at construction that names them, instead of being silently ignored: an amount shown
// wrong with no error is the worst outcome.
(function (ctx) {
  'use strict';

  const { define, nativeClassCallValue } = ctx;

  const call = (selector, args) => nativeClassCallValue('NacreIntl', selector, args);

  // ---------- Locales ----------

  // Which locales and numbering systems the system has, and what the default locale is. Asked once,
  // the first time it is needed
  let localeInfo = null;
  function info() {
    if (localeInfo === null) {
      const raw = call('localeInfo', []);
      localeInfo = {
        defaultLocale: raw.defaultLocale,
        available: new Set(raw.availableLocales),
        numberingSystems: new Set(raw.numberingSystems),
      };
    }
    return localeInfo;
  }

  // Whether it is structurally a valid locale tag (UTS 35's unicode_locale_id). Only the shape is
  // checked, not whether the language exists: 'xx' is valid, it just has no data
  const LANGUAGE_TAG = new RegExp(
    '^([a-z]{2,3}|[a-z]{5,8})' +                       // language
    '(-[a-z]{4})?' +                                    // script
    '(-(?:[a-z]{2}|[0-9]{3}))?' +                       // region
    '((?:-(?:[a-z0-9]{5,8}|[0-9][a-z0-9]{3}))*)' +      // variants
    '((?:-[0-9a-wy-z](?:-[a-z0-9]{2,8})+)*)' +          // extensions
    '(-x(?:-[a-z0-9]{1,8})+)?$');                       // private use
  function canonicalizeTag(tag) {
    const lower = tag.toLowerCase();
    const m = LANGUAGE_TAG.exec(lower);
    if (m === null) throw new RangeError('invalid language tag: ' + tag);
    // The same extension letter or the same variant may not appear twice
    const singletons = (m[5].match(/-[0-9a-wy-z](?=-)/g) || []);
    if (new Set(singletons).size !== singletons.length) {
      throw new RangeError('invalid language tag: ' + tag);
    }
    const variants = m[4] === '' ? [] : m[4].slice(1).split('-');
    if (new Set(variants).size !== variants.length) {
      throw new RangeError('invalid language tag: ' + tag);
    }
    let out = m[1];
    if (m[2]) out += '-' + m[2][1].toUpperCase() + m[2].slice(2);
    if (m[3]) out += m[3].toUpperCase();
    return out + m[4] + m[5] + (m[6] || '');
  }
  // The standard's CanonicalizeLocaleList
  function canonicalizeLocaleList(locales) {
    if (locales === undefined) return [];
    const seen = [];
    if (typeof locales === 'string') return [canonicalizeTag(locales)];
    if (locales === null) throw new TypeError('locales must be a string or an array, got null');
    const list = Object(locales);
    const length = Math.min(Math.max(Math.trunc(Number(list.length)) || 0, 0), 2 ** 32 - 1);
    for (let i = 0; i < length; i++) {
      if (!(i in list)) continue;
      const item = list[i];
      if (typeof item !== 'string' && (typeof item !== 'object' || item === null)) {
        throw new TypeError('locale must be a string or an object, got ' + typeof item);
      }
      const tag = canonicalizeTag(String(item));
      if (!seen.includes(tag)) seen.push(tag);
    }
    return seen;
  }
  // Splits off the extension and private-use parts. Returns { base, nu }: nu is the numbering
  // system in -u-
  function splitExtensions(tag) {
    const at = tag.search(/-[0-9a-z](?=-)/);
    if (at < 0) return { base: tag, nu: undefined };
    const base = tag.slice(0, at);
    const m = /-u(?:-[a-z0-9]{2,8})*?-nu-([a-z0-9]{3,8})(?=-|$)/.exec(tag.slice(at));
    return { base, nu: m === null ? undefined : m[1] };
  }
  // The standard's BestAvailableLocale: removes subtags one at a time from the end until the system
  // has the locale
  function bestAvailable(base) {
    const available = info().available;
    let candidate = base;
    for (;;) {
      if (available.has(candidate)) return candidate;
      let at = candidate.lastIndexOf('-');
      if (at < 0) return undefined;
      if (at >= 2 && candidate[at - 2] === '-') at -= 2;
      candidate = candidate.slice(0, at);
    }
  }
  // Picks the first requested locale the system has; if none, the default locale
  function resolveLocale(requested) {
    for (const tag of requested) {
      const { base, nu } = splitExtensions(tag);
      const found = bestAvailable(base);
      if (found !== undefined) return { locale: found, nu };
    }
    return { locale: info().defaultLocale, nu: undefined };
  }
  function supportedLocales(requested, options) {
    if (options !== undefined) {
      getOption(Object(options), 'localeMatcher', 'string', ['lookup', 'best fit'], 'best fit');
    }
    return requested.filter((tag) => bestAvailable(splitExtensions(tag).base) !== undefined);
  }

  // ---------- Reading options (the standard's GetOption group) ----------

  function getOption(options, name, type, values, fallback) {
    let value = options[name];
    if (value === undefined) return fallback;
    value = type === 'boolean' ? Boolean(value) : String(value);
    if (values !== undefined && !values.includes(value)) {
      throw new RangeError(name + ' has no value "' + value + '"; expected one of: ' +
                           values.join(' / '));
    }
    return value;
  }
  function defaultNumberOption(value, minimum, maximum, fallback, name) {
    if (value === undefined) return fallback;
    const number = Number(value);
    if (Number.isNaN(number) || number < minimum || number > maximum) {
      throw new RangeError(name + ' must be between ' + minimum + ' and ' + maximum +
                           ', got ' + String(value));
    }
    return Math.floor(number);
  }
  function getNumberOption(options, name, minimum, maximum, fallback) {
    return defaultNumberOption(options[name], minimum, maximum, fallback, name);
  }
  // What the runtime cannot do. Reported separately from "invalid per the standard", and the error
  // message names it
  function unsupported(name, value) {
    return new RangeError(name + ': "' + value + '" is not supported by this runtime');
  }
  // Methods the standard has that are not done here yet. The methods stay on the prototype to throw
  // an error that explains itself
  function unsupportedMethod(name) {
    return new TypeError(name + ' is not supported by this runtime');
  }

  // ---------- NumberFormat ----------

  const ROUNDING_INCREMENTS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];
  const ROUNDING_MODES = ['ceil', 'floor', 'expand', 'trunc', 'halfCeil', 'halfFloor',
                          'halfExpand', 'halfTrunc', 'halfEven'];
  // The system's formatting interfaces only have these six rounding modes
  const SUPPORTED_ROUNDING_MODES = ['ceil', 'floor', 'expand', 'trunc', 'halfExpand', 'halfEven'];

  const kSlots = Symbol('Intl.NumberFormat');

  function slotsOf(value, method) {
    const slots = value != null ? value[kSlots] : undefined;
    if (slots === undefined) {
      throw new TypeError('Intl.NumberFormat.prototype.' + method +
                          ' called on a value that is not an Intl.NumberFormat');
    }
    return slots;
  }

  // SetNumberFormatDigitOptions: shared by NumberFormat and PluralRules.
  function resolveDigitOptions(options, minDefault, maxDefault, notation) {
    const minimumIntegerDigits = getNumberOption(options, 'minimumIntegerDigits', 1, 21, 1);
    let minFraction = options.minimumFractionDigits;
    let maxFraction = options.maximumFractionDigits;
    let minSignificant = options.minimumSignificantDigits;
    let maxSignificant = options.maximumSignificantDigits;
    const roundingIncrement = getNumberOption(options, 'roundingIncrement', 1, 5000, 1);
    if (!ROUNDING_INCREMENTS.includes(roundingIncrement)) {
      throw new RangeError('roundingIncrement has no value ' + roundingIncrement +
                           '; expected one of: ' + ROUNDING_INCREMENTS.join(' / '));
    }
    const roundingMode = getOption(options, 'roundingMode', 'string', ROUNDING_MODES, 'halfExpand');
    const roundingPriority = getOption(options, 'roundingPriority', 'string',
                                       ['auto', 'morePrecision', 'lessPrecision'], 'auto');
    const trailingZeroDisplay = getOption(options, 'trailingZeroDisplay', 'string',
                                          ['auto', 'stripIfInteger'], 'auto');
    if (roundingIncrement !== 1) maxDefault = minDefault;
    const hasSignificant = minSignificant !== undefined || maxSignificant !== undefined;
    const hasFraction = minFraction !== undefined || maxFraction !== undefined;
    let needSignificant = true;
    let needFraction = true;
    if (roundingPriority === 'auto') {
      needSignificant = hasSignificant;
      if (needSignificant || (!hasFraction && notation === 'compact')) needFraction = false;
    }
    if (needSignificant) {
      if (hasSignificant) {
        minSignificant = defaultNumberOption(minSignificant, 1, 21, 1, 'minimumSignificantDigits');
        maxSignificant = defaultNumberOption(maxSignificant, minSignificant, 21, 21,
                                             'maximumSignificantDigits');
      } else {
        minSignificant = 1;
        maxSignificant = 21;
      }
    }
    if (needFraction) {
      if (hasFraction) {
        minFraction = defaultNumberOption(minFraction, 0, 100, undefined, 'minimumFractionDigits');
        maxFraction = defaultNumberOption(maxFraction, 0, 100, undefined, 'maximumFractionDigits');
        if (minFraction === undefined) minFraction = Math.min(minDefault, maxFraction);
        else if (maxFraction === undefined) maxFraction = Math.max(maxDefault, minFraction);
        else if (minFraction > maxFraction) {
          throw new RangeError('minimumFractionDigits (' + minFraction +
                               ') is greater than maximumFractionDigits (' + maxFraction + ')');
        }
      } else {
        minFraction = minDefault;
        maxFraction = maxDefault;
      }
    }
    let roundingType;
    let computedPriority = 'auto';
    if (!needSignificant && !needFraction) {
      // Compact notation's default: two significant digits, no fraction digits
      minFraction = 0; maxFraction = 0; minSignificant = 1; maxSignificant = 2;
      roundingType = 'morePrecision';
      computedPriority = 'morePrecision';
    } else if (roundingPriority === 'morePrecision' || roundingPriority === 'lessPrecision') {
      roundingType = roundingPriority;
      computedPriority = roundingPriority;
    } else if (hasSignificant) {
      roundingType = 'significantDigits';
    } else {
      roundingType = 'fractionDigits';
    }
    if (roundingIncrement !== 1) {
      if (roundingType !== 'fractionDigits') {
        throw new TypeError('roundingIncrement can only be used with fraction digits');
      }
      if (maxFraction !== minFraction) {
        throw new RangeError('roundingIncrement needs minimumFractionDigits and ' +
                             'maximumFractionDigits to be equal');
      }
    }
    const out = {
      minimumIntegerDigits,
      roundingType,
      roundingIncrement,
      roundingMode,
      roundingPriority: computedPriority,
      optionRoundingPriority: roundingPriority,
      trailingZeroDisplay,
    };
    if (roundingType !== 'significantDigits') {
      out.minimumFractionDigits = minFraction;
      out.maximumFractionDigits = maxFraction;
    }
    if (roundingType !== 'fractionDigits') {
      out.minimumSignificantDigits = minSignificant;
      out.maximumSignificantDigits = maxSignificant;
    }
    return out;
  }

  function validateSupportedDigitOptions(digits) {
    if (!SUPPORTED_ROUNDING_MODES.includes(digits.roundingMode)) {
      throw unsupported('roundingMode', digits.roundingMode);
    }
    if (digits.optionRoundingPriority !== 'auto') {
      throw unsupported('roundingPriority', digits.optionRoundingPriority);
    }
    if (digits.trailingZeroDisplay !== 'auto') {
      throw unsupported('trailingZeroDisplay', digits.trailingZeroDisplay);
    }
    if (digits.roundingType === 'significantDigits' && digits.minimumIntegerDigits !== 1) {
      throw unsupported('minimumIntegerDigits', digits.minimumIntegerDigits +
                        ' together with significant digits');
    }
  }

  // Construction: reads the options and computes defaults in the standard's order, then has native
  // build a formatter from the result
  function initialize(target, locales, optionsArg) {
    const requested = canonicalizeLocaleList(locales);
    let options;
    if (optionsArg === undefined) options = Object.create(null);
    else if (optionsArg === null) throw new TypeError('options must be an object, got null');
    else options = Object(optionsArg);

    getOption(options, 'localeMatcher', 'string', ['lookup', 'best fit'], 'best fit');
    let numberingSystem = getOption(options, 'numberingSystem', 'string', undefined, undefined);
    if (numberingSystem !== undefined) {
      if (!/^[a-zA-Z0-9]{3,8}(-[a-zA-Z0-9]{3,8})*$/.test(numberingSystem)) {
        throw new RangeError('numberingSystem is not a well-formed numbering system: "' +
                             numberingSystem + '"');
      }
      numberingSystem = numberingSystem.toLowerCase();
    }

    const resolved = resolveLocale(requested);
    const known = info().numberingSystems;
    const fromOption = numberingSystem !== undefined && known.has(numberingSystem);
    const fromTag = resolved.nu !== undefined && known.has(resolved.nu);
    const localeDefault = call('numberingSystem:', [resolved.locale]);
    const slots = { locale: resolved.locale };
    if (fromOption) {
      slots.numberingSystem = numberingSystem;
      // Only when the option matches what the tag says is that part of the tag kept
      if (fromTag && resolved.nu === numberingSystem) slots.locale += '-u-nu-' + numberingSystem;
    } else if (fromTag) {
      slots.numberingSystem = resolved.nu;
      slots.locale += '-u-nu-' + resolved.nu;
    } else {
      slots.numberingSystem = localeDefault;
    }

    // SetNumberFormatUnitOptions
    const style = getOption(options, 'style', 'string',
                            ['decimal', 'percent', 'currency', 'unit'], 'decimal');
    slots.style = style;
    let currency = getOption(options, 'currency', 'string', undefined, undefined);
    if (currency === undefined) {
      if (style === 'currency') throw new TypeError('currency is required when style is "currency"');
    } else if (!/^[A-Za-z]{3}$/.test(currency)) {
      throw new RangeError('currency is not a well-formed currency code: "' + currency + '"');
    }
    const currencyDisplay = getOption(options, 'currencyDisplay', 'string',
                                      ['code', 'symbol', 'narrowSymbol', 'name'], 'symbol');
    const currencySign = getOption(options, 'currencySign', 'string',
                                   ['standard', 'accounting'], 'standard');
    const unit = getOption(options, 'unit', 'string', undefined, undefined);
    if (unit === undefined) {
      if (style === 'unit') throw new TypeError('unit is required when style is "unit"');
    } else if (!/^[a-z]+(-[a-z]+)*$/.test(unit)) {
      throw new RangeError('unit is not a well-formed unit identifier: "' + unit + '"');
    }
    getOption(options, 'unitDisplay', 'string', ['short', 'narrow', 'long'], 'short');
    if (style === 'currency') {
      slots.currency = currency.toUpperCase();
      slots.currencyDisplay = currencyDisplay;
      slots.currencySign = currencySign;
    }

    const notation = getOption(options, 'notation', 'string',
                               ['standard', 'scientific', 'engineering', 'compact'], 'standard');
    slots.notation = notation;

    // SetNumberFormatDigitOptions
    let minDefault = 0;
    let maxDefault = style === 'percent' ? 0 : 3;
    if (style === 'currency' && notation === 'standard') {
      minDefault = maxDefault = call('currencyDigits:', [slots.currency]);
    }
    const digits = resolveDigitOptions(options, minDefault, maxDefault, notation);
    slots.minimumIntegerDigits = digits.minimumIntegerDigits;
    slots.roundingType = digits.roundingType;
    if (digits.minimumFractionDigits !== undefined) {
      slots.minimumFractionDigits = digits.minimumFractionDigits;
      slots.maximumFractionDigits = digits.maximumFractionDigits;
    }
    if (digits.minimumSignificantDigits !== undefined) {
      slots.minimumSignificantDigits = digits.minimumSignificantDigits;
      slots.maximumSignificantDigits = digits.maximumSignificantDigits;
    }
    slots.roundingIncrement = digits.roundingIncrement;
    slots.roundingMode = digits.roundingMode;
    slots.roundingPriority = digits.roundingPriority;
    slots.trailingZeroDisplay = digits.trailingZeroDisplay;

    const compactDisplay = getOption(options, 'compactDisplay', 'string', ['short', 'long'], 'short');
    const groupingDefault = notation === 'compact' ? 'min2' : 'auto';
    if (notation === 'compact') slots.compactDisplay = compactDisplay;
    // useGrouping accepts both booleans and strings (the standard's
    // GetBooleanOrStringNumberFormatOption)
    let useGrouping = options.useGrouping;
    if (useGrouping === undefined) useGrouping = groupingDefault;
    else if (useGrouping === true) useGrouping = 'always';
    else if (!useGrouping) useGrouping = false;
    else {
      useGrouping = String(useGrouping);
      if (!['min2', 'auto', 'always', 'true', 'false'].includes(useGrouping)) {
        throw new RangeError('useGrouping has no value "' + useGrouping +
                             '"; expected one of: min2 / auto / always / true / false');
      }
      if (useGrouping === 'true' || useGrouping === 'false') useGrouping = groupingDefault;
    }
    slots.useGrouping = useGrouping;
    slots.signDisplay = getOption(options, 'signDisplay', 'string',
                                  ['auto', 'never', 'always', 'exceptZero', 'negative'], 'auto');

    // All the errors the standard specifies have been thrown by now. What follows is what the
    // runtime cannot do
    if (style === 'unit') throw unsupported('style', 'unit');
    if (notation === 'engineering') throw unsupported('notation', notation);
    if (notation === 'compact' && compactDisplay === 'long') throw unsupported('compactDisplay', 'long');
    validateSupportedDigitOptions(digits);

    // The copy handed to native: only the fields it needs. One formatter is built per set of
    // options
    const native = {
      locale: resolved.locale,
      numbers: slots.numberingSystem === localeDefault ? null : slots.numberingSystem,
      style,
      currency: slots.currency || null,
      currencyDisplay: slots.currencyDisplay || null,
      currencySign: slots.currencySign || null,
      notation,
      signDisplay: slots.signDisplay,
      useGrouping: slots.useGrouping,
      minimumIntegerDigits: slots.minimumIntegerDigits,
      // Compact notation's default precision is left to the system (it gives the same result as the
      // standard), so it is not passed
      precision: slots.roundingType === 'morePrecision' ? 'default'
        : slots.roundingType === 'significantDigits' ? 'significant' : 'fraction',
      minimumFractionDigits: digits.minimumFractionDigits === undefined ? null : digits.minimumFractionDigits,
      maximumFractionDigits: digits.maximumFractionDigits === undefined ? null : digits.maximumFractionDigits,
      minimumSignificantDigits: digits.minimumSignificantDigits === undefined ? null : digits.minimumSignificantDigits,
      maximumSignificantDigits: digits.maximumSignificantDigits === undefined ? null : digits.maximumSignificantDigits,
      roundingMode: slots.roundingMode,
      roundingIncrement: slots.roundingIncrement,
    };
    slots.formatter = call('numberFormat:', [JSON.stringify(native), native]);
    slots.boundFormat = undefined;
    Object.defineProperty(target, kSlots, { value: slots });
    return target;
  }

  // How values are handed to native. Numbers go as strings, not JSON numbers: JSON has no NaN,
  // Infinity or -0, and the string form is "the shortest form that reads back as the same double",
  // so no bits are lost.
  //   d:<number>   a double      n:<decimal digit string>   an exact decimal (BigInt, numeric
  //                strings)
  function encodeValue(value) {
    if (typeof value === 'object' && value !== null || typeof value === 'function') {
      // ToPrimitive, preferring a number
      const prim = value[Symbol.toPrimitive];
      value = prim != null ? prim.call(value, 'number') : value.valueOf();
      if (typeof value === 'object' && value !== null) value = String(value);
    }
    if (typeof value === 'bigint') return 'n:' + value.toString();
    if (typeof value === 'string') {
      const number = Number(value);
      const text = value.trim();
      // Plain decimal notation is formatted digit for digit as written, without first becoming a
      // double
      if (Number.isFinite(number) && number !== 0 && /^[+-]?(\d+\.?\d*|\.\d+)$/.test(text)) {
        return 'n:' + (text[0] === '+' ? text.slice(1) : text);
      }
      value = number;
    }
    const number = Number(value);   // a Symbol throws a TypeError here, as in the standard
    return Object.is(number, -0) ? 'd:-0' : 'd:' + String(number);
  }
  function formatValue(slots, value) {
    const encoded = encodeValue(value);
    // The system's exact decimals hold at most 38 significant digits. Anything longer cannot avoid
    // losing digits, and "silently losing digits" is worse than throwing
    if (encoded.charCodeAt(0) === 110 /* n */ &&
        encoded.replace(/[^0-9]/g, '').replace(/^0+/, '').length > 38) {
      throw new RangeError('numbers with more than 38 significant digits ' +
                           'are not supported by this runtime');
    }
    return call('formatNumber:', [slots.formatter, encoded]);
  }

  // The standard specifies length 0, so no formal parameters are written
  function NumberFormat() {
    // The standard allows calling without new, with the same effect
    const target = new.target === undefined ? Object.create(NumberFormat.prototype) : this;
    return initialize(target, arguments[0], arguments[1]);
  }
  define(NumberFormat, 'supportedLocalesOf', function supportedLocalesOf(locales, options) {
    return supportedLocales(canonicalizeLocaleList(locales), options);
  });
  Object.defineProperty(NumberFormat, 'prototype', { writable: false });
  const proto = NumberFormat.prototype;
  // format is a getter: what it returns is a bound function that can be passed straight to map
  Object.defineProperty(proto, 'format', {
    configurable: true,
    enumerable: false,
    get() {
      const slots = slotsOf(this, 'format');
      if (slots.boundFormat === undefined) {
        slots.boundFormat = (value) => formatValue(slots, value);
        Object.defineProperty(slots.boundFormat, 'name', { value: '' });
      }
      return slots.boundFormat;
    },
  });
  // These three are not done in this step. The methods stay so they throw an error that explains
  // itself, rather than "is not a function"
  for (const name of ['formatRange', 'formatRangeToParts', 'formatToParts']) {
    define(proto, name, {
      [name]() {
        slotsOf(this, name);
        throw unsupportedMethod('Intl.NumberFormat.prototype.' + name);
      },
    }[name]);
  }
  define(proto, 'resolvedOptions', function resolvedOptions() {
    const slots = slotsOf(this, 'resolvedOptions');
    const out = {};
    // The key order is specified by the standard
    for (const key of ['locale', 'numberingSystem', 'style', 'currency', 'currencyDisplay',
                       'currencySign', 'minimumIntegerDigits', 'minimumFractionDigits',
                       'maximumFractionDigits', 'minimumSignificantDigits',
                       'maximumSignificantDigits', 'useGrouping', 'notation', 'compactDisplay',
                       'signDisplay', 'roundingIncrement', 'roundingMode', 'roundingPriority',
                       'trailingZeroDisplay']) {
      if (slots[key] !== undefined) out[key] = slots[key];
    }
    return out;
  });
  Object.defineProperty(proto, Symbol.toStringTag, {
    value: 'Intl.NumberFormat', writable: false, enumerable: false, configurable: true,
  });

  // ---------- Intl ----------

  const Intl = {};
  Object.defineProperty(Intl, Symbol.toStringTag, {
    value: 'Intl', writable: false, enumerable: false, configurable: true,
  });
  define(Intl, 'NumberFormat', NumberFormat);
  define(Intl, 'getCanonicalLocales', function getCanonicalLocales(locales) {
    return canonicalizeLocaleList(locales);
  });
  define(globalThis, 'Intl', Intl);

  // The other Intl parts share these helpers
  ctx.intl = {
    Intl, call, info, canonicalizeLocaleList, bestAvailable, resolveLocale, getOption,
    defaultNumberOption, supportedLocales, unsupportedMethod, unsupported,
    resolveDigitOptions, validateSupportedDigitOptions,
  };

  // ---------- toLocaleString ----------
  //
  // V8 without ICU ignores these two's arguments entirely. They are replaced with the behavior the
  // standard specifies: the same as new Intl.NumberFormat(locales, options).format(this).
  //
  // Every call has to resolve the options again, so the few most recently used formatters are kept:
  // calling with the same arguments over and over for a column of numbers in a list is the most
  // common use
  const recent = new Map();
  function cachedFormat(locales, options) {
    let key;
    if (locales === undefined && options === undefined) key = '';
    else if ((locales === undefined || typeof locales === 'string') &&
             (options === undefined || (typeof options === 'object' && options !== null))) {
      try { key = JSON.stringify([locales === undefined ? null : locales, options || null]); }
      catch (e) { key = undefined; }
    }
    if (key === undefined) return new NumberFormat(locales, options);
    let formatter = recent.get(key);
    if (formatter === undefined) {
      formatter = new NumberFormat(locales, options);
      if (recent.size >= 32) recent.delete(recent.keys().next().value);
      recent.set(key, formatter);
    }
    return formatter;
  }
  const numberValueOf = Number.prototype.valueOf;
  define(Number.prototype, 'toLocaleString', function toLocaleString() {
    const value = numberValueOf.call(this);   // throws a TypeError if it is not a number
    return formatValue(cachedFormat(arguments[0], arguments[1])[kSlots], value);
  });
  const bigintValueOf = BigInt.prototype.valueOf;
  define(BigInt.prototype, 'toLocaleString', function toLocaleString() {
    const value = bigintValueOf.call(this);
    return formatValue(cachedFormat(arguments[0], arguments[1])[kSlots], value);
  });

  // An array's toLocaleString has to pass the locale and options to each element (ECMA-402 requires
  // it). V8 without ICU does not, so [1234.5].toLocaleString('de-DE') is still written the English
  // way
  const visiting = [];
  function joinLocalized(list, length, locales, options) {
    // Returns an empty string when the array contains itself, the same rule as join
    if (visiting.includes(list)) return '';
    visiting.push(list);
    try {
      let out = '';
      for (let i = 0; i < length; i++) {
        if (i > 0) out += ',';
        const item = list[i];
        if (item !== undefined && item !== null) out += String(item.toLocaleString(locales, options));
      }
      return out;
    } finally {
      visiting.pop();
    }
  }
  define(Array.prototype, 'toLocaleString', function toLocaleString() {
    const list = Object(this);
    const length = Math.min(Math.max(Math.trunc(Number(list.length)) || 0, 0), Number.MAX_SAFE_INTEGER);
    return joinLocalized(list, length, arguments[0], arguments[1]);
  });
  const TypedArray = Object.getPrototypeOf(Int8Array);
  const typedLength = Object.getOwnPropertyDescriptor(TypedArray.prototype, 'length').get;
  define(TypedArray.prototype, 'toLocaleString', function toLocaleString() {
    // When this is not a typed array, the getter itself throws a TypeError
    return joinLocalized(this, typedLength.call(this), arguments[0], arguments[1]);
  });

  // ---------- String.prototype.normalize ----------
  //
  // It does not belong to Intl; it is here because the root cause is the same: V8 without ICU
  // returns the string unchanged and throws no error. It is replaced with the behavior the standard
  // specifies (ECMA-262's String.prototype.normalize); the normalization itself is left to the
  // system, and the acceptance tests compare it with a web page case by case.
  const normalizationForms = ['NFC', 'NFD', 'NFKC', 'NFKD'];
  const asciiOnly = /^[\x00-\x7f]*$/;
  const isWellFormed = String.prototype.isWellFormed;
  const includes = String.prototype.includes;
  function normalizeText(text, form) {
    // ASCII is unchanged in all four forms, so it does not need to cross the bridge
    if (asciiOnly.test(text)) return text;
    return call('normalize:', [text, form]);
  }
  // Where the first code unit from `from` onward that cannot cross the bridge is, or -1 if none.
  // Two kinds:
  //   - Lone surrogates: the bridge carries JSON and UTF-8, and they cannot be converted to UTF-8
  //   - U+FEFF: when the system builds a string from UTF-8 it drops one at the start
  function unbridgeableAt(text, from) {
    for (let i = from; i < text.length; i++) {
      const unit = text.charCodeAt(i);
      if (unit === 0xfeff) return i;
      if (unit >= 0xd800 && unit <= 0xdbff) {
        const next = text.charCodeAt(i + 1);
        if (next >= 0xdc00 && next <= 0xdfff) { i++; continue; }
        return i;
      }
      if (unit >= 0xdc00 && unit <= 0xdfff) return i;
    }
    return -1;
  }
  // Written as a method in an object so that, like the built-in, it cannot be used as a constructor
  // and has no prototype property
  define(String.prototype, 'normalize', {
    normalize() {
      if (this === null || this === undefined) {
        throw new TypeError('String.prototype.normalize called on null or undefined');
      }
      // A template string does the standard's ToString: a Symbol throws, an object is asked for
      // toString first
      const text = `${this}`;
      const form = arguments[0] === undefined ? 'NFC' : `${arguments[0]}`;
      if (!normalizationForms.includes(form)) {
        throw new RangeError('The normalization form should be one of NFC, NFD, NFKC, NFKD.');
      }
      if (isWellFormed.call(text) && !includes.call(text, '\ufeff')) return normalizeText(text, form);
      // There are code units that cannot cross the bridge, and the standard requires them to be
      // kept as is. Neither kind is decomposed, composed with the characters around it, or
      // reordered, so the string is cut at them, each piece is normalized separately and the pieces
      // are joined back; the result is the same as doing it all at once
      let result = '';
      let from = 0;
      for (let at = unbridgeableAt(text, 0); at !== -1; at = unbridgeableAt(text, from)) {
        result += normalizeText(text.slice(from, at), form) + text[at];
        from = at + 1;
      }
      return result + normalizeText(text.slice(from), form);
    },
  }.normalize);

})
