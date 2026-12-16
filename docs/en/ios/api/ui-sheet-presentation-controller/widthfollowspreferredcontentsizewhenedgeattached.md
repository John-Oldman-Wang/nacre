---
type: reference
native: UISheetPresentationController.widthFollowsPreferredContentSizeWhenEdgeAttached
---

# `UISheetPresentationController`: `widthFollowsPreferredContentSizeWhenEdgeAttached` property

The **`widthFollowsPreferredContentSizeWhenEdgeAttached`** property controls whether an edge-attached sheet's width follows preferred content sizing rather than spanning the full width.

## Value

Boolean; defaults to `false`. Read-write.

## Examples

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.prefersEdgeAttachedInCompactHeight = true;
  sheet.widthFollowsPreferredContentSizeWhenEdgeAttached = true;
}
```

**Effect**: lets the edge-attached sheet adopt preferred width sizing.

## Corresponding iOS API

`UISheetPresentationController.widthFollowsPreferredContentSizeWhenEdgeAttached`.

## See also

- [`prefersEdgeAttachedInCompactHeight`](prefersedgeattachedincompactheight.md)
- [`UISheetPresentationController`](../ui-sheet-presentation-controller.md)
