---
type: reference
native: "+[UISheetPresentationControllerDetent customDetentWithIdentifier:resolver:]"
---

# `UISheetPresentationControllerDetent.customDetent()` static method

The **`customDetent()`** static method creates a custom detent with either a fixed height or a dynamic resolver callback (requires iOS 16+).

## Syntax

```
UISheetPresentationControllerDetent.customDetent({ height, identifier })
UISheetPresentationControllerDetent.customDetent({ resolver, identifier })
```

### Parameters

**`options.height`**

Number (in [pt](../units.md), must be `> 0`). Fixed height for the detent. Required when `resolver` is not provided.

**`options.resolver`**

Synchronous callback `(context) => number | null | undefined`. Called when UIKit resolves the detent height, receiving a [`UISheetPresentationControllerDetentResolutionContext`](../ui-sheet-presentation-controller-detent-resolution-context.md).

- Return a positive number: the detent height in pt for that context.
- Return `null` or `undefined`: marks the detent as inactive in that context.
- Returning a non-number or non-positive number throws `TypeError` / `RangeError`.

**`options.identifier`**

Optional string or `null`. The identifier for this detent; UIKit assigns a default identifier when omitted.

### Return value

[`UISheetPresentationControllerDetent`](../ui-sheet-presentation-controller-detent.md).

### Exceptions

**`TypeError`**

- `options` is not an object: `customDetent needs an options object`.
- `resolver` is not a function: `customDetent: resolver must be a function`.
- Neither `resolver` nor `height` is provided: `customDetent needs either height or resolver`.
- `height` is not a number: `customDetent: height must be a number`.

**`RangeError`**

- `height` is not a finite positive number (`<= 0`, `NaN`, or `Infinity`): `customDetent: height must be a positive number`.

## Examples

```js
const fixed = UISheetPresentationControllerDetent.customDetent({
  identifier: 'summary',
  height: 200,
});
const half = UISheetPresentationControllerDetent.customDetent({
  identifier: 'half',
  resolver: (ctx) => ctx.maximumDetentValue * 0.5,
});
console.log(fixed.identifier, half.identifier);
```

**Result**: the console outputs `summary half`.

## Corresponding iOS API

`+[UISheetPresentationControllerDetent customDetentWithIdentifier:resolver:]`. When only `height` is passed, native returns that fixed value directly.

## See also

- [`resolvedValueInContext()`](resolvedvalueincontext.md)
- [`UISheetPresentationControllerDetentResolutionContext`](../ui-sheet-presentation-controller-detent-resolution-context.md)
- [`UISheetPresentationController.invalidateDetents()`](../ui-sheet-presentation-controller/invalidatedetents.md)
