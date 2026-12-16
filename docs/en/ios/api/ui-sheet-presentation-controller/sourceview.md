---
type: reference
native: UISheetPresentationController.sourceView
---

# `UISheetPresentationController`: `sourceView` property

The **`sourceView`** property specifies the view over which the sheet visually centers when applicable (such as in regular width environments like iPad).

## Value

[`UIView`](../ui-view.md), or `null` (default). Read-write.

### Invalid values

Assigning anything other than a `UIView` or `null` throws `TypeError`.

## Examples

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.sourceView = button;
}
```

**Effect**: aligns or centers the sheet relative to `button` on devices where sheet anchoring applies.

## Corresponding iOS API

`UISheetPresentationController.sourceView`.

## See also

- [`UISheetPresentationController`](../ui-sheet-presentation-controller.md)
