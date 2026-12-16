---
type: reference
native: UISheetPresentationControllerDetent.identifier
---

# `UISheetPresentationControllerDetent`: `identifier` property

The **`identifier`** property is the identifier string for this detent.

## Value

String. Read-only; assigning to it throws `TypeError`.

- [`mediumDetent()`](mediumdetent.md) has `'com.apple.UIKit.medium'`.
- [`largeDetent()`](largedetent.md) has `'com.apple.UIKit.large'`.
- [`customDetent()`](customdetent.md) uses the passed `identifier`, or a system-generated default identifier when omitted.

## Examples

```js
console.log(UISheetPresentationControllerDetent.mediumDetent().identifier);
console.log(UISheetPresentationControllerDetent.largeDetent().identifier);
```

**Result**: the console outputs `com.apple.UIKit.medium` and `com.apple.UIKit.large`.

## Corresponding iOS API

`UISheetPresentationControllerDetent.identifier`.

## See also

- [`UISheetPresentationController.selectedDetentIdentifier`](../ui-sheet-presentation-controller/selecteddetentidentifier.md)
- [`UISheetPresentationController.largestUndimmedDetentIdentifier`](../ui-sheet-presentation-controller/largestundimmeddetentidentifier.md)
