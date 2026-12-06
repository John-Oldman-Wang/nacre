---
type: reference
native: "androidx.recyclerview.widget.GridLayoutManager#GridLayoutManager(Context, int, int, boolean)"
---

# `GridLayoutManager()` constructor

The **`GridLayoutManager()`** constructor creates a [`GridLayoutManager`](../grid-layout-manager.md): a layout manager that arranges the list's items as a grid.

## Syntax

```
new GridLayoutManager({ spanCount })
new GridLayoutManager({ spanCount, spanSizes, orientation, reverseLayout, stackFromEnd, initialPrefetchItemCount, recycleChildrenOnDetach, smoothScrollbarEnabled })
```

### Parameters

**`options.spanCount`**

Required. How many cells per row (per column when laid out horizontally), an integer, 1 or greater; the value is converted with `Number()`, and a fractional number is truncated toward zero. See [`spanCount`](spancount.md).

**`options.spanSizes`**

Optional. How many cells each kind of item takes: an object whose keys are `viewType` and whose values are integers, 1 or greater. The default is `{}`, and all items take one cell. See [`spanSizes`](spansizes.md).

**`options.orientation`**, **`options.reverseLayout`**, **`options.initialPrefetchItemCount`**, **`options.recycleChildrenOnDetach`**, **`options.smoothScrollbarEnabled`**

Optional, the same as the members of the same name in [`LinearLayoutManager()`](../linear-layout-manager/constructor.md), with the same defaults.

**`options.stackFromEnd`**

Optional, inherited from `LinearLayoutManager`. Must be `false` (default); passing `true` throws `TypeError` (`GridLayoutManager` does not support `stackFromEnd`).

A member whose value is `undefined` is the same as not given.

### Return value

A new `GridLayoutManager` that isn't yet used by any list.

### Exceptions

`spanCount` is checked first, then `spanSizes`, and finally the inherited members.

**`TypeError`**

- options isn't an object, for example `3` was passed: `GridLayoutManager: the options are not an object`.
- `spanCount` wasn't given, including when options wasn't passed or options is `null`: `GridLayoutManager: spanCount is required`.
- `spanCount` isn't a finite number: `GridLayoutManager: spanCount: expected a finite number, got "x"`.
- `spanSizes` isn't an object: `GridLayoutManager: spanSizes: expected an object mapping view types to span sizes, got "x"`.
- A value in `spanSizes` isn't a finite number: `GridLayoutManager: spanSizes.header: expected a finite number, got "abc"`.
- `orientation` is wrong: `GridLayoutManager: orientation has no value "diagonal"; expected one of: horizontal / vertical`.
- `stackFromEnd` is `true`: `GridLayoutManager: stackFromEnd is not supported on GridLayoutManager; use reverseLayout instead`.
- `initialPrefetchItemCount` isn't a finite number: `GridLayoutManager: initialPrefetchItemCount: expected a finite number, got "x"`.

**`RangeError`**

- `spanCount` is less than 1 after truncation: `GridLayoutManager: spanCount: expected an integer not less than 1, got 0`.
- A value in `spanSizes` is less than 1 after truncation: `GridLayoutManager: spanSizes.header: expected an integer not less than 1, got 0`.
- `initialPrefetchItemCount` is negative after truncation: `GridLayoutManager: initialPrefetchItemCount: expected an integer not less than 0, got -1`.

## Examples

```js
const grid = new GridLayoutManager({ spanCount: 4, spanSizes: { header: 4 } });
console.log(grid.spanCount, grid.spanSizes.header, grid.orientation);
```

**Result**: The console prints `4 4 vertical`.

```js
try {
  new GridLayoutManager({ spanCount: 0 });
} catch (err) {
  console.log(String(err));
}
```

**Result**: The console prints `RangeError: GridLayoutManager: spanCount: expected an integer not less than 1, got 0`.

## Corresponding Android API

`new GridLayoutManager(Context context, int spanCount, int orientation, boolean reverseLayout)` and `new GridLayoutManager(Context context, int spanCount)`. No `Context` is passed, and the parameters are all written in one options object. `spanSizes` corresponds to `setSpanSizeLookup()`, called after construction.

## See also

- [`GridLayoutManager`](../grid-layout-manager.md)
- [`LinearLayoutManager()`](../linear-layout-manager/constructor.md): the inherited members
