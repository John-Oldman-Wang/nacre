---
type: reference
native: UISheetPresentationController.preferredCornerRadius
---

# `UISheetPresentationController`: `preferredCornerRadius` property

The **`preferredCornerRadius`** property sets the corner radius of the sheet in [pt](../units.md).

## Value

A non-negative number, or `null` for UIKit's automatic dimension (default). Read-write.

### Invalid values

- Passing a value that is neither a number nor `null` / `undefined` throws `TypeError: preferredCornerRadius must be a number or null`.
- Passing a negative number, `NaN`, or `Infinity` throws `RangeError: preferredCornerRadius must be a non-negative number or null`.

## Examples

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.preferredCornerRadius = 24;
  console.log(sheet.preferredCornerRadius);
  sheet.preferredCornerRadius = null;
}
```

**Result**: sets the radius to `24` pt, then resets to UIKit's automatic radius with `null`.

## Corresponding iOS API

`UISheetPresentationController.preferredCornerRadius`. UIKit's negative sentinel value maps to `null` here.

## See also

- [`UISheetPresentationController`](../ui-sheet-presentation-controller.md)
