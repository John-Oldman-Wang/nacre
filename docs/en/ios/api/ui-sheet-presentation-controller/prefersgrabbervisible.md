---
type: reference
native: UISheetPresentationController.prefersGrabberVisible
---

# `UISheetPresentationController`: `prefersGrabberVisible` property

The **`prefersGrabberVisible`** property controls whether a drag grabber handle is shown at the top of the sheet.

## Value

Boolean; defaults to `false`. Read-write.

## Examples

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.prefersGrabberVisible = true;
}
```

**Effect**: displays the system grabber bar centered at the top of the sheet.

## Corresponding iOS API

`UISheetPresentationController.prefersGrabberVisible`.

## See also

- [`UISheetPresentationController`](../ui-sheet-presentation-controller.md)
