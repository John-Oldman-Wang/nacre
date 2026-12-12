---
type: reference
native: DDMatchMoneyAmount.amount
---

# `DDMatchMoneyAmount`: `amount` property

The **`amount`** property is the amount.

## Value

A number.

- Read-only; assigning to it throws `TypeError`.
- The amount; for example, `$12.50` in the text is `12.5`.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'It costs $12.50.';
scratch.detectValuesForPatterns(['moneyAmount']).then((found) => {
  const match = found.moneyAmount === undefined ? undefined : found.moneyAmount[0];
  console.log(match === undefined ? 'Not recognized' : match.amount);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: Prints `12.5`.

## Corresponding iOS API

`DDMatchMoneyAmount.amount`.

## See also

- [`DDMatchMoneyAmount`](../dd-match-money-amount.md)
