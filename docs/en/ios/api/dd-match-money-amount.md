---
type: reference
native: DDMatchMoneyAmount
---

# `DDMatchMoneyAmount`

**`DDMatchMoneyAmount`** represents an amount of money recognized in text.

When the patterns passed to [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) include `'moneyAmount'`, the result's `moneyAmount` key is an array of these: one for each amount in the text.

**Inheritance**: `EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchMoneyAmount`

## Constructor

Cannot be created with `new`. `new DDMatchMoneyAmount()` throws `TypeError: Illegal constructor: DDMatchMoneyAmount is created by the runtime, not by new`.

## Instance properties

Also inherits [`matchedString`](dd-match/matchedstring.md) from [`DDMatch`](dd-match.md): the recognized original text.

| Property | Description |
| --- | --- |
| [`currency`](dd-match-money-amount/currency.md) <small>read-only</small> | The currency, as a three-letter currency code such as `'USD'` |
| [`amount`](dd-match-money-amount/amount.md) <small>read-only</small> | The amount; for example, `$12.50` in the text is `12.5` |

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'It costs $12.50.';
scratch.detectValuesForPatterns(['moneyAmount']).then((found) => {
  const match = found.moneyAmount === undefined ? undefined : found.moneyAmount[0];
  console.log(match === undefined ? 'Not recognized' : match.currency);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: Prints `USD`.

## Corresponding iOS API

| ObjC | JS |
| --- | --- |
| `DDMatchMoneyAmount.currency` | `match.currency` |
| `DDMatchMoneyAmount.amount` | `match.amount` |

## See also

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
