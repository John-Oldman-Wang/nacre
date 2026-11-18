// @ts-nocheck — this file feeds invalid input in bulk (null for options, numbers for locales);
// marking every place with @ts-expect-error would obscure what is being tested.
//
// Comparison cases for Intl.NumberFormat. The acceptance suite runs them in two places, the Intl of
// a web page on the same device and the runtime's own Intl, and compares them one by one: this is
// what "consistent with the Web" checks.
//
// intlNumberCases must be **self-contained**: it is sent into the web page via toString() and run
// there, so the function body can't use anything else in this file, nor syntax beyond ES5 that a
// web page might not have. It returns an array of [label, function that produces the result]; the
// caller runs them (the runtime side runs them in batches, so the thirty-odd thousand cases don't
// occupy the main thread in one go).
//
// The first segment of the label is the category:
//   F  format(): locale | options | value
//   R  resolvedOptions(): locale | options
//   L  what a locale tag resolves to    LF  what that locale formats
//   S  supportedLocalesOf / getCanonicalLocales
//   E  what invalid options should throw
//   X  other entry points: toLocaleString, BigInt, strings, without new…
export function intlNumberCases() {
  var out = [];
  var show = function (v) { return typeof v === 'bigint' ? v + 'n' : Object.is(v, -0) ? '-0' : String(v); };
  var run = function (label, fn) { out.push([label, fn]); };
  var locales = ['en-US', 'zh-CN', 'de-DE', 'ja-JP', 'ar-EG', 'en-IN', 'fr-FR', 'hi-IN', 'pt-BR', 'de-CH', 'ru-RU',
                 'es-ES', 'pl-PL', 'en-GB', 'ko-KR', 'th-TH', 'fa-IR', 'he-IL', 'zh-TW', 'zh-Hant-HK', 'bn-BD'];
  var values = [0, 1, -1, 1234567.891, 0.5, 1.005, 2.5, 3.5, 1234.5, 0.256, -0, 1e21, 0.000001234,
                987654321.123456789, NaN, Infinity, -Infinity, 1234, 12345, 100, 0.1 + 0.2, 1.45, -1234.5, 5e-7,
                -0.4, 0.045, -0.0004, 12345.678, -1];
  var options = [
    {}, { maximumFractionDigits: 0 }, { minimumFractionDigits: 2 }, { minimumFractionDigits: 2, maximumFractionDigits: 2 },
    { style: 'percent' }, { style: 'percent', maximumFractionDigits: 1 },
    { style: 'currency', currency: 'USD' }, { style: 'currency', currency: 'JPY' }, { style: 'currency', currency: 'EUR' },
    { style: 'currency', currency: 'CNY' }, { style: 'currency', currency: 'USD', currencyDisplay: 'code' },
    { style: 'currency', currency: 'USD', currencyDisplay: 'name' }, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 },
    { useGrouping: false }, { minimumIntegerDigits: 3 }, { maximumSignificantDigits: 3 }, { minimumSignificantDigits: 5 },
    { signDisplay: 'always' }, { signDisplay: 'exceptZero' }, { signDisplay: 'never' }, { signDisplay: 'negative' },
    { style: 'currency', currency: 'USD', currencySign: 'accounting' }, { style: 'currency', currency: 'USD', signDisplay: 'always' },
    { style: 'percent', signDisplay: 'exceptZero' },
    { useGrouping: 'always' }, { useGrouping: 'min2' }, { useGrouping: true },
    { roundingMode: 'halfEven', maximumFractionDigits: 0 }, { roundingMode: 'trunc', maximumFractionDigits: 1 },
    { roundingMode: 'ceil', maximumFractionDigits: 0 }, { roundingMode: 'floor', maximumFractionDigits: 0 },
    { roundingMode: 'expand', maximumFractionDigits: 0 }, { roundingMode: 'halfTrunc', maximumFractionDigits: 0 },
    { roundingMode: 'halfCeil', maximumFractionDigits: 0 }, { roundingMode: 'halfFloor', maximumFractionDigits: 0 },
    { numberingSystem: 'arab' }, { numberingSystem: 'latn' },
    { numberingSystem: 'hanidec' }, { numberingSystem: 'thai' }, { numberingSystem: 'deva' }, { numberingSystem: 'fullwide' },
    { numberingSystem: 'arab', style: 'currency', currency: 'USD' }, { useGrouping: 'always', style: 'currency', currency: 'EUR' }, { useGrouping: 'min2', style: 'percent' },
    { signDisplay: 'negative', style: 'currency', currency: 'USD' }, { signDisplay: 'negative', maximumFractionDigits: 0 },
    { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' },
    { notation: 'scientific' }, { notation: 'engineering' }, { notation: 'compact' }, { notation: 'compact', compactDisplay: 'long' },
    { style: 'unit', unit: 'kilometer' },
    { trailingZeroDisplay: 'stripIfInteger', minimumFractionDigits: 2 },
    { maximumFractionDigits: 20 }, { maximumFractionDigits: 6 }, { style: 'currency', currency: 'KWD' },
    { style: 'currency', currency: 'usd' }, { roundingIncrement: 5, maximumFractionDigits: 2, minimumFractionDigits: 2 },
    { roundingPriority: 'morePrecision', maximumSignificantDigits: 2, maximumFractionDigits: 3 },
    // Combinations: each option matching on its own doesn't mean combinations match
    { notation: 'compact', maximumFractionDigits: 1 }, { notation: 'compact', maximumSignificantDigits: 3 },
    { notation: 'compact', style: 'currency', currency: 'USD' }, { notation: 'compact', useGrouping: 'always' },
    { notation: 'compact', signDisplay: 'always' }, { notation: 'compact', style: 'percent' },
    { notation: 'scientific', maximumFractionDigits: 1 }, { notation: 'scientific', maximumSignificantDigits: 2 },
    { style: 'percent', minimumFractionDigits: 2 }, { style: 'percent', numberingSystem: 'thai' },
    { style: 'percent', signDisplay: 'negative' },
    { style: 'currency', currency: 'USD', maximumSignificantDigits: 3 },
    { style: 'currency', currency: 'EUR', roundingIncrement: 5, minimumFractionDigits: 2, maximumFractionDigits: 2 },
    { style: 'currency', currency: 'USD', currencySign: 'accounting', signDisplay: 'exceptZero' },
    { style: 'currency', currency: 'USD', currencySign: 'accounting', signDisplay: 'never' },
    { style: 'currency', currency: 'JPY', currencyDisplay: 'name', signDisplay: 'always' },
    { style: 'currency', currency: 'CNY', currencyDisplay: 'narrowSymbol', useGrouping: false },
    { minimumIntegerDigits: 3, useGrouping: false, minimumFractionDigits: 1 },
    { minimumIntegerDigits: 2, maximumSignificantDigits: 3 },
    { roundingMode: 'floor', style: 'currency', currency: 'USD' }, { roundingMode: 'ceil', style: 'percent', maximumFractionDigits: 1 },
  ];
  for (var l = 0; l < locales.length; l++) for (var o = 0; o < options.length; o++) for (var v = 0; v < values.length; v++) {
    (function (loc, opt, val) {
      run('F|' + loc + '|' + JSON.stringify(opt) + '|' + show(val), function () { return new Intl.NumberFormat(loc, opt).format(val); });
    })(locales[l], options[o], values[v]);
  }
  // The resolved options (the key order must match too)
  for (var o2 = 0; o2 < options.length; o2++) for (var l2 = 0; l2 < 3; l2++) {
    (function (loc, opt) {
      run('R|' + loc + '|' + JSON.stringify(opt), function () { return new Intl.NumberFormat(loc, opt).resolvedOptions(); });
    })(['en-US', 'ar-EG', 'ja-JP'][l2], options[o2]);
  }
  // How locale tags are resolved
  // When no locale is given, or the given one can't be resolved and falls back to the default, the
  // runtime follows **the system's preferred language**.
  // The web page doesn't: to resist fingerprinting it squeezes the system language into a few
  // (Simplified Chinese with the Hong Kong region is zh-CN in the web page, German for Austria is
  // de-DE), using a private system interface to do it. We deliberately don't follow the web page on
  // this.
  //
  // So on the web page side these cases explicitly specify the default locale the runtime got (the
  // acceptance suite puts it in __nacreDefaultLocale), checking that "not specified" equals
  // "specifying the system's preferred language"; how that language itself is written is still
  // checked against the web page. The runtime side has no such variable, and loc() returns its
  // input unchanged
  var systemLocale = (typeof __nacreDefaultLocale === 'string') ? __nacreDefaultLocale : undefined;
  var loc = function (tag) {
    if (systemLocale === undefined) return tag;
    if (tag === undefined || typeof tag === 'number') return systemLocale;   // number → empty list → default
    if (typeof tag === 'string') return [tag, systemLocale];                  // the second one is only used if the first can't be resolved
    return tag;                                                               // null and the like: still throw
  };
  var tags = [undefined, 'zh', 'zh-CN', 'zh-Hans', 'zh-Hans-CN', 'zh-TW', 'zh-HK', 'en', 'en-GB', 'EN-us', 'en-ZZ', 'xx', 'xx-YY',
              'de-CH-1996', 'sr-Latn-RS', 'pt', 'pt-PT', 'es-419', 'en-US-u-nu-arab', 'ar-u-nu-latn', 'th-TH-u-nu-thai',
              'en_US', '', 'e', 'english', 'en-', 'i-klingon', 'und', 'en-US-x-private', 'tlh', 'yue-Hant-HK', 'fil', 'nb', 'no'];
  for (var t = 0; t < tags.length; t++) {
    (function (tag) {
      run('L|' + String(tag), function () { return new Intl.NumberFormat(loc(tag)).resolvedOptions().locale; });
      run('LF|' + String(tag), function () { return new Intl.NumberFormat(loc(tag)).format(1234567.891); });
    })(tags[t]);
  }
  run('L|[xx,de-DE]', function () { return new Intl.NumberFormat(['xx', 'de-DE']).resolvedOptions().locale; });
  run('L|[]', function () { return new Intl.NumberFormat([]).resolvedOptions().locale === new Intl.NumberFormat().resolvedOptions().locale; });
  run('L|null', function () { return new Intl.NumberFormat(null).resolvedOptions().locale; });
  run('L|5', function () { return new Intl.NumberFormat(loc(5)).resolvedOptions().locale; });
  run('L|[5]', function () { return new Intl.NumberFormat([5]).resolvedOptions().locale; });
  run('S|supportedLocalesOf', function () { return Intl.NumberFormat.supportedLocalesOf(['zh-CN', 'xx', 'en-us', 'de-CH-1996']); });
  run('S|getCanonicalLocales', function () { return Intl.getCanonicalLocales(['EN-us', 'zh-hans-cn', 'sr-latn']); });
  // Invalid options
  var bad = [{ style: 'money' }, { style: 'currency' }, { style: 'currency', currency: 'US' }, { style: 'currency', currency: '12$' },
             { currencyDisplay: 'big' }, { minimumFractionDigits: -1 }, { minimumFractionDigits: 101 }, { maximumFractionDigits: 1, minimumFractionDigits: 3 },
             { minimumIntegerDigits: 0 }, { minimumIntegerDigits: 22 }, { maximumSignificantDigits: 0 }, { minimumSignificantDigits: 3, maximumSignificantDigits: 2 },
             { useGrouping: 'sometimes' }, { signDisplay: 'loud' }, { notation: 'tiny' }, { roundingMode: 'up' }, { localeMatcher: 'exact' },
             { numberingSystem: 'bad!' }, { style: 'unit' }, { minimumFractionDigits: 'x' }, { maximumFractionDigits: 2.7 }, { minimumFractionDigits: '2' },
             null, 5, 'str'];
  for (var b = 0; b < bad.length; b++) {
    (function (opt) {
      run('E|' + JSON.stringify(opt), function () { return new Intl.NumberFormat('en-US', opt).format(1234.5678); });
    })(bad[b]);
  }
  // Other entry points
  run('X|toLocaleString()', function () { return (1234567.891).toLocaleString('de-DE'); });
  run('X|toLocaleString currency', function () { return (1234.5).toLocaleString('ja-JP', { style: 'currency', currency: 'JPY' }); });
  run('X|bigint.toLocaleString', function () { return (123456789012345678901234567890n).toLocaleString('en-US'); });
  run('X|format(bigint)', function () { return new Intl.NumberFormat('de-DE').format(12345678901234567890n); });
  run('X|format(bigint) currency', function () { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(-98765432109876543210n); });
  run('X|format(string)', function () { return new Intl.NumberFormat('en-US').format('1234.5'); });
  run('X|format(string bad)', function () { return new Intl.NumberFormat('en-US').format('abc'); });
  run('X|format(null)', function () { return new Intl.NumberFormat('en-US').format(null); });
  run('X|format(undefined)', function () { return new Intl.NumberFormat('en-US').format(undefined); });
  run('X|format(true)', function () { return new Intl.NumberFormat('en-US').format(true); });
  run('X|format()', function () { return new Intl.NumberFormat('en-US').format(); });
  run('X|format is bound', function () { var f = new Intl.NumberFormat('en-US').format; return [1234, 5678].map(f).join('|'); });
  run('X|without new', function () { return Intl.NumberFormat('en-US').format(1234); });
  run('X|toString tag', function () { return Object.prototype.toString.call(new Intl.NumberFormat()) + Object.prototype.toString.call(Intl); });
  run('X|instanceof', function () { return new Intl.NumberFormat() instanceof Intl.NumberFormat; });
  run('X|format.name/length', function () { var d = Object.getOwnPropertyDescriptor(Intl.NumberFormat.prototype, 'format'); return [typeof d.get, Intl.NumberFormat.length, Intl.NumberFormat.name, new Intl.NumberFormat().format.length]; });
  run('X|keys', function () { return Object.getOwnPropertyNames(Intl.NumberFormat.prototype).sort(); });
  run('X|array.toLocaleString', function () { return [1234.5, 0.5].toLocaleString('de-DE'); });
  run('X|large safe', function () { return new Intl.NumberFormat('en-US').format(9007199254740993); });
  run('X|1e-7', function () { return new Intl.NumberFormat('en-US', { maximumFractionDigits: 10 }).format(1e-7); });
  run('X|bigint 45 digits', function () { return new Intl.NumberFormat('en-US').format(123456789012345678901234567890123456789012345n); });
  run('X|string long decimal', function () { return new Intl.NumberFormat('en-US', { maximumFractionDigits: 20 }).format('1234567890123456789.123456789'); });
  run('X|string exp', function () { return new Intl.NumberFormat('en-US').format('1e3'); });
  run('X|string hex', function () { return new Intl.NumberFormat('en-US').format('0x10'); });
  run('X|string spaces', function () { return new Intl.NumberFormat('en-US').format('  12.50  '); });
  run('X|123456789012345680000', function () { return new Intl.NumberFormat('en-US').format(123456789012345680000); });
    return out;
}

// These option sets are **deliberately not supported** by the runtime: the system's public
// formatting interfaces can't produce them. They work in the web page, so instead of being
// compared, construction is asserted to throw RangeError.
export const INTL_NUMBER_UNSUPPORTED = [
  '{"roundingMode":"halfTrunc","maximumFractionDigits":0}',
  '{"roundingMode":"halfCeil","maximumFractionDigits":0}',
  '{"roundingMode":"halfFloor","maximumFractionDigits":0}',
  '{"notation":"engineering"}',
  '{"notation":"compact","compactDisplay":"long"}',
  '{"style":"unit","unit":"kilometer"}',
  '{"trailingZeroDisplay":"stripIfInteger","minimumFractionDigits":2}',
  '{"roundingPriority":"morePrecision","maximumSignificantDigits":2,"maximumFractionDigits":3}',
  // "Minimum integer digits" together with significant digits: the system's interface allows only
  // one or the other
  '{"minimumIntegerDigits":2,"maximumSignificantDigits":3}',
];

// Also deliberately unsupported, but not grouped by options: these cases assert a RangeError.
//   45-digit BigInt: the system's decimal type holds at most 38 significant digits; longer ones
//   lose digits
export const INTL_NUMBER_REJECTED_LABELS = ['X|bigint 45 digits'];

// Runs one case and normalizes the result to a string. If it throws, records the exception's name.
// Must be self-contained too (the web page uses its toString()).
export function intlRunCase(fn) {
  try {
    var r = fn();
    return typeof r === 'string' ? r : JSON.stringify(r);
  } catch (e) {
    return '抛 ' + (e && e.name);
  }
}
