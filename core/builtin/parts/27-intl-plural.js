// Intl.PluralRules: locale-aware plural category selection following ECMA-402.
//
// This is one part of the built-in script: the whole file is a single function expression; the
// runtime compiles and runs the parts in file-name order and calls each function once with the
// shared ctx.
(function (ctx) {
  'use strict';

  const { define } = ctx;
  const {
    Intl, call, canonicalizeLocaleList, resolveLocale, getOption, supportedLocales,
    unsupported, unsupportedMethod, resolveDigitOptions, validateSupportedDigitOptions,
  } = ctx.intl;

  const kSlots = Symbol('Intl.PluralRules');

  function slotsOf(value, method) {
    const slots = value != null ? value[kSlots] : undefined;
    if (slots === undefined) {
      throw new TypeError('Intl.PluralRules.prototype.' + method +
                          ' called on a value that is not an Intl.PluralRules');
    }
    return slots;
  }

  function initialize(target, locales, optionsArg) {
    const requested = canonicalizeLocaleList(locales);
    let options;
    if (optionsArg === undefined) options = Object.create(null);
    else if (optionsArg === null) throw new TypeError('options must be an object, got null');
    else options = Object(optionsArg);

    getOption(options, 'localeMatcher', 'string', ['lookup', 'best fit'], 'best fit');
    const type = getOption(options, 'type', 'string', ['cardinal', 'ordinal'], 'cardinal');
    const notation = getOption(options, 'notation', 'string',
                               ['standard', 'scientific', 'engineering', 'compact'], 'standard');

    const resolved = resolveLocale(requested);
    const digits = resolveDigitOptions(options, 0, 3, 'standard');
    if (notation !== 'standard') throw unsupported('notation', notation);
    validateSupportedDigitOptions(digits);

    const slots = {
      locale: resolved.locale,
      type,
      notation,
      minimumIntegerDigits: digits.minimumIntegerDigits,
    };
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

    const native = {
      locale: resolved.locale,
      type,
      minimumIntegerDigits: digits.minimumIntegerDigits,
      precision: digits.roundingType === 'significantDigits' ? 'significant' : 'fraction',
      minimumFractionDigits: digits.minimumFractionDigits === undefined ? null : digits.minimumFractionDigits,
      maximumFractionDigits: digits.maximumFractionDigits === undefined ? null : digits.maximumFractionDigits,
      minimumSignificantDigits: digits.minimumSignificantDigits === undefined ? null : digits.minimumSignificantDigits,
      maximumSignificantDigits: digits.maximumSignificantDigits === undefined ? null : digits.maximumSignificantDigits,
      roundingMode: digits.roundingMode,
      roundingIncrement: digits.roundingIncrement,
    };
    const built = call('pluralRules:', [JSON.stringify(native), native]);
    slots.ruleId = built.id;
    slots.pluralCategories = built.categories;

    Object.defineProperty(target, kSlots, { value: slots });
    return target;
  }

  function PluralRules() {
    if (new.target === undefined) {
      throw new TypeError("Constructor Intl.PluralRules requires 'new'");
    }
    return initialize(this, arguments[0], arguments[1]);
  }
  define(PluralRules, 'supportedLocalesOf', function supportedLocalesOf(locales, options) {
    return supportedLocales(canonicalizeLocaleList(locales), options);
  });
  Object.defineProperty(PluralRules, 'prototype', { writable: false });

  const proto = PluralRules.prototype;
  define(proto, 'select', function select(value) {
    const slots = slotsOf(this, 'select');
    const n = Number(value);
    if (!Number.isFinite(n)) return 'other';
    // Absolute value: CLDR plural rules depend only on |n|. Pass as decimal-precise double text.
    const abs = n === 0 ? 0 : Math.abs(n);
    return call('selectPlural:', [slots.ruleId, 'd:' + abs]);
  });
  define(proto, 'selectRange', function selectRange() {
    slotsOf(this, 'selectRange');
    throw unsupportedMethod('Intl.PluralRules.prototype.selectRange');
  });
  define(proto, 'resolvedOptions', function resolvedOptions() {
    const slots = slotsOf(this, 'resolvedOptions');
    const out = {};
    for (const key of ['locale', 'type', 'notation', 'minimumIntegerDigits',
                       'minimumFractionDigits', 'maximumFractionDigits',
                       'minimumSignificantDigits', 'maximumSignificantDigits']) {
      if (slots[key] !== undefined) out[key] = slots[key];
    }
    out.pluralCategories = slots.pluralCategories.slice();
    for (const key of ['roundingIncrement', 'roundingMode', 'roundingPriority',
                       'trailingZeroDisplay']) {
      if (slots[key] !== undefined) out[key] = slots[key];
    }
    return out;
  });
  Object.defineProperty(proto, Symbol.toStringTag, {
    value: 'Intl.PluralRules', writable: false, enumerable: false, configurable: true,
  });
  define(Intl, 'PluralRules', PluralRules);
})
