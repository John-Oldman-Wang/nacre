---
type: reference
native: UISheetPresentationControllerDetentResolutionContext.maximumDetentValue
---

# `UISheetPresentationControllerDetentResolutionContext`: `maximumDetentValue` property

The **`maximumDetentValue`** property is the maximum height value a detent can resolve to in the current container, in [pt](../units.md).

## Value

Number (pt). Read-only; assigning to it throws `TypeError`.

## Examples

```js
const detent = UISheetPresentationControllerDetent.customDetent({
  resolver: (context) => Math.min(360, context.maximumDetentValue * 0.5),
});
```

**Effect**: picks the smaller of 360 pt and half the container's maximum detent height.

## Corresponding iOS API

`UISheetPresentationControllerDetentResolutionContext.maximumDetentValue`.

## See also

- [`UISheetPresentationControllerDetentResolutionContext`](../ui-sheet-presentation-controller-detent-resolution-context.md)
- [`containerTraitCollection`](containertraitcollection.md)
