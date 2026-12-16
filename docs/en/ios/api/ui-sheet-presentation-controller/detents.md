---
type: reference
native: UISheetPresentationController.detents
---

# `UISheetPresentationController`: `detents` property

The **`detents`** property is the ordered array of height stops at which the sheet can rest, ordered from smallest to largest height.

## Value

An array of [`UISheetPresentationControllerDetent`](../ui-sheet-presentation-controller-detent.md), which must be non-empty.

- Read-write.
- Defaults to `[UISheetPresentationControllerDetent.largeDetent()]`.
- Writing the array retains its elements and keeps any dynamic `customDetent` resolvers alive while the sheet uses them.

### Invalid values

- Passing a non-iterable value or an element that isn't a `UISheetPresentationControllerDetent` throws `TypeError`.
- Passing an empty array `[]` throws `RangeError: detents cannot be empty`.

The previous value stays unchanged.

## Examples

```js
const sheet = page.sheetPresentationController;
if (sheet) {
  sheet.detents = [
    UISheetPresentationControllerDetent.mediumDetent(),
    UISheetPresentationControllerDetent.largeDetent(),
  ];
}
```

**Effect**: lets the sheet stop at both medium and large heights.

## Corresponding iOS API

`UISheetPresentationController.detents`.

## See also

- [`UISheetPresentationControllerDetent`](../ui-sheet-presentation-controller-detent.md)
- [`selectedDetentIdentifier`](selecteddetentidentifier.md)
- [`invalidateDetents()`](invalidatedetents.md)
