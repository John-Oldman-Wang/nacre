// NSLocale: the system's preferred languages and region, and a locale's formats (currency, decimal
// point, quotation marks…).
// The notification that the locale changed is localechange on application.
//
// Users' own settings differ from device to device, so only types and relations are asserted;
// hard-coded values all come from objects with an explicit locale such as new NSLocale('de_DE'),
// which hold on any device.

// If a group of assertions throws midway, only that group is lost, not the ones after it
/**
 * @param {string} name
 * @param {() => void} fn
 */
function group(name, fn) {
  try {
    fn();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.log('  ✗ ' + name + ' 这一组中断了 = ' + message + '（期望跑完）');
  }
}

/**
 * Does something that should throw and describes what actually happened in one sentence
 * @param {() => void} fn
 * @returns {string}
 */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name + ': ' + err.message : String(err);
  }
}

/** @param {unknown} v */
const isStringArray = (v) => Array.isArray(v) && v.every((s) => typeof s === 'string');

/** @param {import("../main.js").StepContext} ctx */
export function stepLocale(ctx) {
  const { assert } = ctx;
  console.log('--- NSLocale ---');

  group('用户的设置', () => {
    const languages = NSLocale.preferredLanguages;
    assert('preferredLanguages 是字符串数组', isStringArray(languages), true);
    assert('preferredLanguages 至少有一个', languages.length >= 1, true);
    // When no locale is passed, Intl uses the first of the preferred languages (shortened), so the
    // language part is the same
    assert('preferredLanguages[0] 的语言和 Intl 的默认地区一样',
           languages[0].split('-')[0],
           new Intl.NumberFormat().resolvedOptions().locale.split('-')[0]);

    const current = NSLocale.currentLocale;
    assert('currentLocale 是 NSLocale', current instanceof NSLocale, true);
    assert('currentLocale 的 localeIdentifier 不是空串', current.localeIdentifier.length > 0, true);
    assert('currentLocale 的 languageCode 是字符串', typeof current.languageCode, 'string');
    assert('currentLocale 的 decimalSeparator 是字符串', typeof current.decimalSeparator, 'string');

    const auto = NSLocale.autoupdatingCurrentLocale;
    assert('autoupdatingCurrentLocale 是 NSLocale', auto instanceof NSLocale, true);
    assert('autoupdatingCurrentLocale 和 currentLocale 是同一个地区',
           auto.localeIdentifier, current.localeIdentifier);
    assert('systemLocale 是 NSLocale', NSLocale.systemLocale instanceof NSLocale, true);
    console.log('  这台设备：preferredLanguages ' + JSON.stringify(languages) +
                '，currentLocale ' + current.localeIdentifier +
                '，regionCode ' + current.regionCode + '，currencyCode ' + current.currencyCode +
                '，languageIdentifier ' + current.languageIdentifier +
                '，decimalSeparator ' + current.decimalSeparator + '，usesMetricSystem ' + current.usesMetricSystem +
                '，systemLocale "' + NSLocale.systemLocale.localeIdentifier + '"');
  });

  group('一个地区的各项', () => {
    const de = new NSLocale('de_DE');
    assert('new NSLocale 得到 NSLocale', de instanceof NSLocale, true);
    assert('de_DE 的 localeIdentifier', de.localeIdentifier, 'de_DE');
    assert('de_DE 的 languageCode', de.languageCode, 'de');
    assert('de_DE 的 languageIdentifier 是字符串', typeof de.languageIdentifier, 'string');
    assert('de_DE 的 regionCode', de.regionCode, 'DE');
    assert('de_DE 的 scriptCode 是 null', de.scriptCode, null);
    assert('de_DE 的 variantCode 是 null', de.variantCode, null);
    assert('de_DE 的 calendarIdentifier', de.calendarIdentifier, 'gregorian');
    // When the identifier doesn't specify a collation, it gives 'standard' (measured; Apple's
    // documentation doesn't say)
    assert('de_DE 的 collationIdentifier', de.collationIdentifier, 'standard');
    assert('de_DE 的 collatorIdentifier 是字符串', typeof de.collatorIdentifier, 'string');
    assert('de_DE 用公制', de.usesMetricSystem, true);
    assert('de_DE 的小数点是逗号', de.decimalSeparator, ',');
    assert('de_DE 的千分位是点', de.groupingSeparator, '.');
    assert('de_DE 的货币', de.currencyCode, 'EUR');
    assert('de_DE 的货币符号', de.currencySymbol, '€');
    assert('de_DE 的引号', de.quotationBeginDelimiter + de.quotationEndDelimiter, '„“');
    assert('de_DE 的单引号', de.alternateQuotationBeginDelimiter + de.alternateQuotationEndDelimiter, '‚‘');
    console.log('  de_DE：languageIdentifier ' + de.languageIdentifier + '，collatorIdentifier ' + de.collatorIdentifier);

    const us = new NSLocale('en_US');
    assert('en_US 不用公制', us.usesMetricSystem, false);
    assert('en_US 的货币', us.currencyCode, 'USD');
    assert('en_US 的货币符号', us.currencySymbol, '$');
    assert('en_US 的小数点', us.decimalSeparator, '.');

    const zh = new NSLocale('zh_Hans_CN');
    assert('zh_Hans_CN 的 languageCode', zh.languageCode, 'zh');
    // Written with underscores, the default script for that language and region is dropped and the
    // identifier changes accordingly (measured; Apple's documentation doesn't say): China defaults
    // to Simplified, Taiwan to Traditional. A non-default script is kept; written with hyphens it's
    // kept too
    assert('zh_Hans_CN 的 scriptCode 是 null', zh.scriptCode, null);
    assert('zh_Hans_CN 的 localeIdentifier 去掉了文字', zh.localeIdentifier, 'zh_CN');
    assert('zh_Hant_TW 的 scriptCode 是 null', new NSLocale('zh_Hant_TW').scriptCode, null);
    assert('zh_Hant_CN 的 scriptCode', new NSLocale('zh_Hant_CN').scriptCode, 'Hant');
    assert('zh-Hant-TW（短横线）的 scriptCode', new NSLocale('zh-Hant-TW').scriptCode, 'Hant');
    // preferredLanguages gives the hyphenated form with the script kept: that's what tells
    // Simplified from Traditional when choosing the UI language
    assert('zh-Hans-CN（短横线）的 scriptCode', new NSLocale('zh-Hans-CN').scriptCode, 'Hans');
    assert('zh_Hans_CN 的 regionCode', zh.regionCode, 'CN');
    assert('zh_Hans_CN 的货币', zh.currencyCode, 'CNY');

    assert('只有语言没有地区：regionCode 是 null', new NSLocale('fr').regionCode, null);
    assert('en_US_POSIX 的 variantCode', new NSLocale('en_US_POSIX').variantCode, 'POSIX');
    assert('@calendar=japanese 的 calendarIdentifier',
           new NSLocale('ja_JP@calendar=japanese').calendarIdentifier, 'japanese');
    assert('@collation=phonebook 的 collationIdentifier',
           new NSLocale('de_DE@collation=phonebook').collationIdentifier, 'phonebook');
    assert('localeWithLocaleIdentifier 和 new 一样',
           NSLocale.localeWithLocaleIdentifier('fr_FR').languageCode, 'fr');
  });

  group('把代码翻译成名字', () => {
    const en = new NSLocale('en_US');
    assert('localizedStringForLocaleIdentifier', en.localizedStringForLocaleIdentifier('fr_FR'), 'French (France)');
    assert('localizedStringForLanguageCode', en.localizedStringForLanguageCode('de'), 'German');
    assert('localizedStringForCountryCode', en.localizedStringForCountryCode('JP'), 'Japan');
    // The last two are examples from Apple's documentation
    assert('localizedStringForScriptCode', en.localizedStringForScriptCode('Hans'), 'Simplified Han');
    assert('localizedStringForScriptCode 繁体', en.localizedStringForScriptCode('Hant'), 'Traditional Han');
    assert('localizedStringForVariantCode 是字符串或 null',
           ['string', 'object'].includes(typeof en.localizedStringForVariantCode('POSIX')), true);
    assert('localizedStringForCalendarIdentifier', en.localizedStringForCalendarIdentifier('gregorian'), 'Gregorian Calendar');
    assert('localizedStringForCollationIdentifier', en.localizedStringForCollationIdentifier('phonebook'), 'Phonebook Sort Order');
    assert('localizedStringForCurrencyCode', en.localizedStringForCurrencyCode('EUR'), 'Euro');
    assert('localizedStringForCollatorIdentifier 是字符串或 null',
           ['string', 'object'].includes(typeof en.localizedStringForCollatorIdentifier('de')), true);
    assert('用中文的名字', new NSLocale('zh_Hans_CN').localizedStringForLanguageCode('en'), '英语');
    // Arguments are converted like strings: numbers become strings
    assert('参数不是字符串时转成字符串', typeof en.localizedStringForCountryCode(/** @type {any} */ (840)),
           typeof en.localizedStringForCountryCode('840'));
  });

  group('列表和换算', () => {
    assert('availableLocaleIdentifiers 里有 de_DE', NSLocale.availableLocaleIdentifiers.includes('de_DE'), true);
    assert('ISOLanguageCodes 里有 en', NSLocale.ISOLanguageCodes.includes('en'), true);
    assert('ISOCountryCodes 里有 CN', NSLocale.ISOCountryCodes.includes('CN'), true);
    assert('ISOCurrencyCodes 里有 CNY', NSLocale.ISOCurrencyCodes.includes('CNY'), true);
    assert('commonISOCurrencyCodes 里有 USD', NSLocale.commonISOCurrencyCodes.includes('USD'), true);
    // Which separator the canonical form of a locale identifier uses isn't stated in Apple's
    // documentation; measurement decides
    assert('canonicalLocaleIdentifierFromString', NSLocale.canonicalLocaleIdentifierFromString('en-US'), 'en-US');
    console.log('  canonicalLocaleIdentifierFromString：en_us → ' + NSLocale.canonicalLocaleIdentifierFromString('en_us') +
                '，zh-hans-cn → ' + NSLocale.canonicalLocaleIdentifierFromString('zh-hans-cn'));
    assert('canonicalLanguageIdentifierFromString', NSLocale.canonicalLanguageIdentifierFromString('en_US'), 'en-US');
    assert('阿拉伯文从右往左', NSLocale.characterDirectionForLanguage('ar'), 'rightToLeft');
    assert('英文从左往右', NSLocale.characterDirectionForLanguage('en'), 'leftToRight');
    assert('英文的行从上往下', NSLocale.lineDirectionForLanguage('en'), 'topToBottom');
  });

  group('写错和不支持的', () => {
    const de = new NSLocale('de_DE');
    assert('属性只读：写 regionCode 抛 TypeError',
           thrown(() => { /** @type {any} */ (de).regionCode = 'US'; }).startsWith('TypeError'), true);
    assert('写了之后没变', de.regionCode, 'DE');
    assert('preferredLanguages 只读：写了抛 TypeError',
           thrown(() => { /** @type {any} */ (NSLocale).preferredLanguages = []; }).startsWith('TypeError'), true);
    // String arguments aren't nullable: undefined and null count as empty strings
    assert('new NSLocale() 不抛', thrown(() => new (/** @type {any} */ (NSLocale))()), '没抛');
    assert('new NSLocale() 的 localeIdentifier 是空串', new (/** @type {any} */ (NSLocale))().localeIdentifier, '');
    assert('能继承：子类 new 出来的 localeIdentifier 照常',
           (() => { class MyLocale extends NSLocale {} return new MyLocale('en_US').localeIdentifier; })(), 'en_US');
    // countryCode is the same value as regionCode, and Apple plans to deprecate it, so it isn't
    // bound
    assert('没有 countryCode', 'countryCode' in de, false);
    // Splitting into components and joining back: use the properties of new NSLocale(id) and
    // canonicalLocaleIdentifierFromString instead
    assert('没有 componentsFromLocaleIdentifier', 'componentsFromLocaleIdentifier' in NSLocale, false);
    assert('没有 windowsLocaleCodeFromLocaleIdentifier', 'windowsLocaleCodeFromLocaleIdentifier' in NSLocale, false);
  });

  group('地区变了的通知', () => {
    const noop = () => {};
    assert('application 上能监听 localechange',
           thrown(() => application.addEventListener('localechange', noop)), '没抛');
    assert('能取消监听 localechange',
           thrown(() => application.removeEventListener('localechange', noop)), '没抛');
  });
}
