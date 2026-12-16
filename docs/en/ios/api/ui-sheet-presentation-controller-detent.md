---
type: reference
native: UISheetPresentationControllerDetent
status: partial
---

# `UISheetPresentationControllerDetent`

**`UISheetPresentationControllerDetent`** represents a height stop at which a sheet presentation controller ([`UISheetPresentationController`](ui-sheet-presentation-controller.md)) can rest, such as medium, large, or a custom height.

**Inheritance**: `EventTarget` → `NSObject` → `UISheetPresentationControllerDetent`

## Constructor

Can't be created with `new`. `new UISheetPresentationControllerDetent()` throws `TypeError: Illegal constructor: UISheetPresentationControllerDetent has no public initializer; use mediumDetent(), largeDetent(), or customDetent()`.

Create detents with the three static methods below.

## Static methods

| Method | Description |
| --- | --- |
| [`UISheetPresentationControllerDetent.mediumDetent()`](ui-sheet-presentation-controller-detent/mediumdetent.md) | System detent at roughly half the screen height |
| [`UISheetPresentationControllerDetent.largeDetent()`](ui-sheet-presentation-controller-detent/largedetent.md) | System detent at full sheet height |
| [`UISheetPresentationControllerDetent.customDetent()`](ui-sheet-presentation-controller-detent/customdetent.md) | Custom detent with a fixed height or dynamic resolver callback |

## Instance properties

| Property | Description |
| --- | --- |
| [`identifier`](ui-sheet-presentation-controller-detent/identifier.md) <small>read-only</small> | The detent's identifier string |
| [`backgroundEffect`](ui-sheet-presentation-controller-detent/backgroundeffect.md) | Background visual effect applied when the sheet rests at this detent (requires iOS 26.1+) |

## Instance methods

| Method | Description |
| --- | --- |
| [`resolvedValueInContext()`](ui-sheet-presentation-controller-detent/resolvedvalueincontext.md) | Resolves this detent's height in the given context in [pt](units.md), or `null` if inactive |

## Examples

```js
const detents = [
  UISheetPresentationControllerDetent.customDetent({ height: 220, identifier: 'compact' }),
  UISheetPresentationControllerDetent.mediumDetent(),
  UISheetPresentationControllerDetent.largeDetent(),
];
console.log(detents.map((d) => d.identifier).join(', '));
```

**Result**: the console outputs `compact, com.apple.UIKit.medium, com.apple.UIKit.large`.

## Corresponding iOS API

`UISheetPresentationControllerDetent`.

## See also

- [`UISheetPresentationController`](ui-sheet-presentation-controller.md): assign detents to its `detents` property
- [`UISheetPresentationControllerDetentResolutionContext`](ui-sheet-presentation-controller-detent-resolution-context.md)
