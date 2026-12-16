---
type: reference
native: UISheetPresentationController.prefersPageSizing
---

# `UISheetPresentationController`: `prefersPageSizing` property

The **`prefersPageSizing`** property controls whether the sheet sizes for readable page width instead of other sizing preferences.

## Value

Boolean. Read-write.

## Examples

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.prefersPageSizing = false;
}
```

**Effect**: opts out of readable page width sizing in environments where page sizing applies.

## Corresponding iOS API

`UISheetPresentationController.prefersPageSizing`.

## See also

- [`UISheetPresentationController`](../ui-sheet-presentation-controller.md)
