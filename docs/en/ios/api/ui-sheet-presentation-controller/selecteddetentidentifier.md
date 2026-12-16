---
type: reference
native: UISheetPresentationController.selectedDetentIdentifier
---

# `UISheetPresentationController`: `selectedDetentIdentifier` property

The **`selectedDetentIdentifier`** property is the identifier of the currently selected detent, or `null` (which rests at the smallest active detent).

## Value

String or `null`; defaults to `null`.

- Read-write.
- Setting it to the [`identifier`](../ui-sheet-presentation-controller-detent/identifier.md) of an item in [`detents`](detents.md) selects that detent; wrapping the write inside [`animateChanges()`](animatechanges.md) animates the height change.
- Changing it programmatically does **not** fire [`detentchange`](detentchange-event.md); that event fires only when the user interactively drags to a new detent.

## Examples

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.detents = [
    UISheetPresentationControllerDetent.mediumDetent(),
    UISheetPresentationControllerDetent.largeDetent(),
  ];
  sheet.animateChanges(() => {
    sheet.selectedDetentIdentifier = 'com.apple.UIKit.large';
  });
}
```

**Effect**: animates the sheet to the large detent.

## Corresponding iOS API

`UISheetPresentationController.selectedDetentIdentifier`.

## See also

- [`detents`](detents.md)
- [`detentchange`](detentchange-event.md)
- [`animateChanges()`](animatechanges.md)
