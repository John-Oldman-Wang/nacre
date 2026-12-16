---
type: reference
native: UISheetPresentationController.prefersEdgeAttachedInCompactHeight
---

# `UISheetPresentationController`: `prefersEdgeAttachedInCompactHeight` property

The **`prefersEdgeAttachedInCompactHeight`** property controls whether the sheet attaches to the bottom edge in compact vertical height (such as landscape iPhone) instead of covering the full screen.

## Value

Boolean; defaults to `false`. Read-write.

## Examples

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.prefersEdgeAttachedInCompactHeight = true;
}
```

**Effect**: keeps the modal presented as an edge-attached bottom sheet in compact height instead of switching to full screen.

## Corresponding iOS API

`UISheetPresentationController.prefersEdgeAttachedInCompactHeight`.

## See also

- [`widthFollowsPreferredContentSizeWhenEdgeAttached`](widthfollowspreferredcontentsizewhenedgeattached.md)
- [`UISheetPresentationController`](../ui-sheet-presentation-controller.md)
