---
type: reference
native: "-[UISheetPresentationController animateChanges:]"
---

# `UISheetPresentationController`: `animateChanges()` method

The **`animateChanges()`** method synchronously executes a callback whose changes to the sheet (such as changing [`selectedDetentIdentifier`](selecteddetentidentifier.md) or calling [`invalidateDetents()`](invalidatedetents.md)) are applied with a sheet transition animation.

## Syntax

```
animateChanges(changes)
```

### Parameters

**`changes`**

A synchronous callback taking no arguments.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- `changes` is not a function: `animateChanges: changes must be a function`.

If `changes` itself throws an error, it is propagated to the caller.

## Examples

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.animateChanges(() => {
    sheet.selectedDetentIdentifier = 'com.apple.UIKit.large';
  });
}
```

**Effect**: animates the sheet to the new height using UIKit's sheet transition.

## Corresponding iOS API

`-[UISheetPresentationController animateChanges:]`.

## See also

- [`selectedDetentIdentifier`](selecteddetentidentifier.md)
- [`invalidateDetents()`](invalidatedetents.md)
