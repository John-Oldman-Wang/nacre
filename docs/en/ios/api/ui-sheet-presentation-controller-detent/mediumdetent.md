---
type: reference
native: "+[UISheetPresentationControllerDetent mediumDetent]"
---

# `UISheetPresentationControllerDetent.mediumDetent()` static method

The **`mediumDetent()`** static method returns the system detent for roughly half the screen height.

## Syntax

```
UISheetPresentationControllerDetent.mediumDetent()
```

### Parameters

None.

### Return value

[`UISheetPresentationControllerDetent`](../ui-sheet-presentation-controller-detent.md), with `identifier` `'com.apple.UIKit.medium'`. This detent is inactive in compact height (such as landscape iPhone).

### Exceptions

None.

## Examples

```js
const medium = UISheetPresentationControllerDetent.mediumDetent();
console.log(medium.identifier);
```

**Result**: the console outputs `com.apple.UIKit.medium`.

## Corresponding iOS API

`+[UISheetPresentationControllerDetent mediumDetent]`.

## See also

- [`largeDetent()`](largedetent.md)
- [`customDetent()`](customdetent.md)
