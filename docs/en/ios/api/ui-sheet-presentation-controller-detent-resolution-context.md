---
type: reference
native: UISheetPresentationControllerDetentResolutionContext
---

# `UISheetPresentationControllerDetentResolutionContext`

**`UISheetPresentationControllerDetentResolutionContext`** represents the context UIKit passes when resolving a dynamic [`customDetent()`](ui-sheet-presentation-controller-detent/customdetent.md) height, providing the container's trait collection and the maximum available detent height.

**Inheritance**: `EventTarget` → `NSObject` → `UISheetPresentationControllerDetentResolutionContext`

## Constructor

Can't be created with `new`. `new UISheetPresentationControllerDetentResolutionContext()` throws `TypeError: Illegal constructor: UISheetPresentationControllerDetentResolutionContext has no public initializer; it is passed to a custom detent resolver`.

Instances are provided by UIKit as the argument to a dynamic `customDetent` `resolver` callback.

## Instance properties

| Property | Description |
| --- | --- |
| [`containerTraitCollection`](ui-sheet-presentation-controller-detent-resolution-context/containertraitcollection.md) <small>read-only</small> | The [`UITraitCollection`](ui-trait-collection.md) of the sheet's container view |
| [`maximumDetentValue`](ui-sheet-presentation-controller-detent-resolution-context/maximumdetentvalue.md) <small>read-only</small> | The maximum height value a detent can resolve to, in [pt](units.md) |

## Examples

```js
const detent = UISheetPresentationControllerDetent.customDetent({
  identifier: 'sixty-percent',
  resolver: (context) => {
    console.log(context instanceof UISheetPresentationControllerDetentResolutionContext);
    return context.maximumDetentValue * 0.6;
  },
});
```

**Effect**: when the sheet is presented, UIKit calls `resolver` synchronously and sets the detent height to 60% of the container's current maximum height.

## Corresponding iOS API

`UISheetPresentationControllerDetentResolutionContext` protocol.

## See also

- [`UISheetPresentationControllerDetent.customDetent()`](ui-sheet-presentation-controller-detent/customdetent.md)
- [`UISheetPresentationControllerDetent.resolvedValueInContext()`](ui-sheet-presentation-controller-detent/resolvedvalueincontext.md)
