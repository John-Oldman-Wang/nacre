---
type: reference
status: partial
---

# `Intl.PluralRules`

**`Intl.PluralRules`** selects the plural form category (`'zero'`, `'one'`, `'two'`, `'few'`, `'many'`, or `'other'`) for a number according to a locale's cardinal or ordinal rules. For example, in English cardinals `1` is `'one'` and `2` is `'other'`; in English ordinals `1`, `2`, `3`, `4` are `'one'` (1st), `'two'` (2nd), `'few'` (3rd), and `'other'` (4th); Chinese always returns `'other'`.

Written the same way as in browsers, following the standard (ECMA-402). For locale tag rules and which locale is used when none is passed, see [`Intl.NumberFormat`](intl.md).

**Inheritance**: `Intl.PluralRules`

## Constructor

[`Intl.PluralRules()`](intl-plural/constructor.md)

Creates a plural-rules object with the given locale and options. It cannot be changed after creation.

## Static methods

| Method | Description |
| --- | --- |
| [`Intl.PluralRules.supportedLocalesOf()`](intl-plural/supportedlocalesof.md) | Picks out the given locales for which the system has data |

## Instance methods

| Method | Description |
| --- | --- |
| [`select()`](intl-plural/select.md) | Selects the plural category for a number |
| [`resolvedOptions()`](intl-plural/resolvedoptions.md) | Returns the actual locale, type, digit settings, and `pluralCategories` used |
| [`selectRange()`](intl-plural/selectrange.md) | Throws `TypeError` when called |

## Do results match the browser?

**Plural rules and locale data come from Android's built-in ICU (`android.icu.text.PluralRules`).** How options are parsed, what the defaults are, and which cases throw follow ECMA-402. Cardinal and ordinal rules, digit options, `resolvedOptions()`, `supportedLocalesOf()`, and unsupported-option errors all passed acceptance on a physical Pixel 6 (Debug and Release).

## Examples

```js
const enCard = new Intl.PluralRules('en-US');
console.log(enCard.select(0), enCard.select(1), enCard.select(2));

const enOrd = new Intl.PluralRules('en-US', { type: 'ordinal' });
console.log([1, 2, 3, 4].map((n) => enOrd.select(n)).join(', '));
```

**Result**: the console outputs `other one other`, then `one, two, few, other`.

## See also

- [`Intl.NumberFormat`](intl.md): locale-aware number, currency, and percentage formatting
- [`Intl.DateTimeFormat`](intl-date.md): locale-aware date and time formatting
