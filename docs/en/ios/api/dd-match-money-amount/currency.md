---
type: reference
native: DDMatchMoneyAmount.currency
---

# `DDMatchMoneyAmount`: `currency` property

The **`currency`** property is the currency, as a three-letter currency code.

## Value

A string.

- Read-only; assigning to it throws `TypeError`.
- The currency, as a three-letter currency code such as `'USD'`.
- It never changes; there is no change event.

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

`DDMatchMoneyAmount.currency`.

## See also

- [`DDMatchMoneyAmount`](../dd-match-money-amount.md)
