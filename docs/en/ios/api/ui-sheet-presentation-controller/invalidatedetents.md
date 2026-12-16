---
type: reference
native: "-[UISheetPresentationController invalidateDetents]"
---

# `UISheetPresentationController`: `invalidateDetents()` method

The **`invalidateDetents()`** method tells UIKit to re-evaluate custom detents ([`customDetent()`](../ui-sheet-presentation-controller-detent/customdetent.md)) on the next layout pass (requires iOS 16+).

## Syntax

```
invalidateDetents()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None.

## Examples

```js
let contentHeight = 220;
const detent = UISheetPresentationControllerDetent.customDetent({
  identifier: 'dynamic',
  resolver: () => contentHeight,
});
sheet.detents = [detent];

// Re-evaluate custom detent height after content grows
contentHeight = 320;
sheet.animateChanges(() => {
  sheet.invalidateDetents();
});
```

**Effect**: calls the `resolver` again on the next layout pass and animates the sheet height to `320` pt.

## Corresponding iOS API

`-[UISheetPresentationController invalidateDetents]`.

## See also

- [`animateChanges()`](animatechanges.md)
- [`UISheetPresentationControllerDetent.customDetent()`](../ui-sheet-presentation-controller-detent/customdetent.md)
