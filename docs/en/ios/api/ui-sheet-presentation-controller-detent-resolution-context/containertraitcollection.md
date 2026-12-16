---
type: reference
native: UISheetPresentationControllerDetentResolutionContext.containerTraitCollection
---

# `UISheetPresentationControllerDetentResolutionContext`: `containerTraitCollection` property

The **`containerTraitCollection`** property is the [`UITraitCollection`](../ui-trait-collection.md) of the sheet's container view.

## Value

[`UITraitCollection`](../ui-trait-collection.md).

- Read-only. Assigning to it throws `TypeError`.
- Inside a custom detent `resolver`, read fields such as `verticalSizeClass` or `horizontalSizeClass` to pick a height or return `null` when the detent should be inactive.

## Examples

```js
const detent = UISheetPresentationControllerDetent.customDetent({
  resolver: (context) => (
    context.containerTraitCollection.verticalSizeClass === 'compact' ? null : 240
  ),
});
```

**Effect**: returns `null` to deactivate this detent in compact vertical size classes (such as landscape on iPhone), and `240` pt otherwise.

## Corresponding iOS API

`UISheetPresentationControllerDetentResolutionContext.containerTraitCollection`.

## See also

- [`UISheetPresentationControllerDetentResolutionContext`](../ui-sheet-presentation-controller-detent-resolution-context.md)
- [`maximumDetentValue`](maximumdetentvalue.md)
