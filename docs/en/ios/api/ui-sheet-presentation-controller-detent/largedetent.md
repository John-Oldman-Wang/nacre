---
type: reference
native: "+[UISheetPresentationControllerDetent largeDetent]"
---

# `UISheetPresentationControllerDetent.largeDetent()` static method

The **`largeDetent()`** static method returns the system detent for full sheet height.

## Syntax

```
UISheetPresentationControllerDetent.largeDetent()
```

### Parameters

None.

### Return value

[`UISheetPresentationControllerDetent`](../ui-sheet-presentation-controller-detent.md), with `identifier` `'com.apple.UIKit.large'`.

### Exceptions

None.

## Examples

```js
const large = UISheetPresentationControllerDetent.largeDetent();
console.log(large.identifier);
```

**Result**: the console outputs `com.apple.UIKit.large`.

## Corresponding iOS API

`+[UISheetPresentationControllerDetent largeDetent]`.

## See also

- [`mediumDetent()`](mediumdetent.md)
- [`customDetent()`](customdetent.md)
