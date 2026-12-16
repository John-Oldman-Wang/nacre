// @ts-nocheck — self-contained ES5 table sent into Safari WKWebView via toString().
// Comparison cases for Intl.PluralRules.
//
// Categories:
//   S  select(): locale | options | value
//   R  resolvedOptions(): locale | options
//   L  supportedLocalesOf / locale fallback
//   E  error cases (without new, invalid tags, invalid options)
export function intlPluralCases() {
  var out = [];
  var run = function (label, fn) { out.push([label, fn]); };
  var locales = ['en-US', 'zh-CN', 'ru-RU', 'ar-EG', 'fr-FR', 'pl-PL', 'de-DE', 'ja-JP', 'cy', 'ga', 'uk', 'hi-IN'];
  var cardValues = [0, 1, 2, 3, 4, 5, 6, 10, 11, 12, 14, 15, 19, 20, 21, 22, 24, 25, 100, 101, 102, 104, 111, 1.0, 1.5, 2.5, 1000, 1000000, -1, 0.5];
  var ordValues = [0, 1, 2, 3, 4, 5, 6, 10, 11, 12, 13, 21, 22, 23, 24, 31, 32, 33, 101, 102, 103, 111];
  var digitOpts = [
    {},
    { minimumFractionDigits: 1, maximumFractionDigits: 1 },
    { minimumFractionDigits: 2, maximumFractionDigits: 2 },
    { maximumFractionDigits: 0 },
    { minimumIntegerDigits: 3 },
    { minimumSignificantDigits: 2, maximumSignificantDigits: 3 },
  ];

  // S: cardinal select
  for (var li = 0; li < locales.length; li++) {
    var loc = locales[li];
    for (var oi = 0; oi < digitOpts.length; oi++) {
      var opt = digitOpts[oi];
      for (var vi = 0; vi < cardValues.length; vi++) {
        (function (l, o, v) {
          run('S:card|' + l + '|' + JSON.stringify(o) + '|' + v, function () {
            return new Intl.PluralRules(l, o).select(v);
          });
        })(loc, opt, cardValues[vi]);
      }
    }
  }

  // S: ordinal select
  for (var li2 = 0; li2 < locales.length; li2++) {
    var loc2 = locales[li2];
    for (var vi2 = 0; vi2 < ordValues.length; vi2++) {
      (function (l, v) {
        run('S:ord|' + l + '|' + v, function () {
          return new Intl.PluralRules(l, { type: 'ordinal' }).select(v);
        });
      })(loc2, ordValues[vi2]);
    }
  }

  // R: resolvedOptions
  for (var li3 = 0; li3 < locales.length; li3++) {
    (function (l) {
      run('R:card|' + l, function () {
        return new Intl.PluralRules(l).resolvedOptions();
      });
      run('R:ord|' + l, function () {
        return new Intl.PluralRules(l, { type: 'ordinal' }).resolvedOptions();
      });
    })(locales[li3]);
  }
  run('R:sig|en-US', function () {
    return new Intl.PluralRules('en-US', { minimumSignificantDigits: 2, maximumSignificantDigits: 4 }).resolvedOptions();
  });

  // L: supportedLocalesOf
  run('L:supported', function () {
    return Intl.PluralRules.supportedLocalesOf(['xx-YY', 'en-US', 'zh-CN']);
  });

  // E: errors
  run('E:no-new', function () { return Intl.PluralRules(); });
  run('E:bad-type', function () { return new Intl.PluralRules('en-US', { type: 'bad' }); });
  run('E:bad-tag', function () { return new Intl.PluralRules('en_US'); });
  run('E:null-opts', function () { return new Intl.PluralRules('en-US', null); });

  return out;
}
