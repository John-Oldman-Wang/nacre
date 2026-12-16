---
type: reference
native: "-[UISheetPresentationControllerDetent resolvedValueInContext:]"
---

# `UISheetPresentationControllerDetent`: `resolvedValueInContext()` method

The **`resolvedValueInContext()`** method resolves this detent's height for the given context (requires iOS 16+).

## Syntax

```
resolvedValueInContext(context)
```

### Parameters

**`context`**

A [`UISheetPresentationControllerDetentResolutionContext`](../ui-sheet-presentation-controller-detent-resolution-context.md) object, typically received as the argument to another custom detent's `resolver`.

### Return value

Number (in [pt](../units.md)), or `null`. Returns `null` when the detent is inactive in that context (for example `mediumDetent()` in compact vertical size classes, or a dynamic detent whose `resolver` returned `null`).

### Exceptions

**`TypeError`**

- `context` is not a native object or not a `UISheetPresentationControllerDetentResolutionContext`.

## Examples

```js
const fixed = UISheetPresentationControllerDetent.customDetent({ height: 180 });
const probe = UISheetPresentationControllerDetent.customDetent({
  resolver: (context) => {
    const h = fixed.resolvedValueInContext(context);
    return h === null ? 200 : h + 40;
  },
});
console.log(probe.identifier.length > 0);
```

**Result**: when the sheet layout evaluates `probe`, it reads `fixed`'s resolved height `180` in the same context and returns `220`.

## Corresponding iOS API

`-[UISheetPresentationControllerDetent resolvedValueInContext:]`. UIKit's `UISheetPresentationControllerDetentInactive` sentinel is converted to JS `null`.

## See also

- [`customDetent()`](customdetent.md)
- [`UISheetPresentationControllerDetentResolutionContext`](../ui-sheet-presentation-controller-detent-resolution-context.md)
