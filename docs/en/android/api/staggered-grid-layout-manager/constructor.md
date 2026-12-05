---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager#StaggeredGridLayoutManager(int, int)"
---

# `StaggeredGridLayoutManager()` constructor

The **`StaggeredGridLayoutManager()`** constructor creates a [`StaggeredGridLayoutManager`](../staggered-grid-layout-manager.md): a layout manager that arranges the list's items as a staggered grid.

## Syntax

```
new StaggeredGridLayoutManager({ spanCount })
new StaggeredGridLayoutManager({ spanCount, orientation, reverseLayout, gapStrategy, fullSpanViewTypes })
```

### Parameters

**`options.spanCount`**

Required. How many columns (how many rows when laid out horizontally), an integer, 1 or greater; the value is converted with `Number()`, and a fractional number is truncated toward zero. See [`spanCount`](spancount.md).

**`options.orientation`**

Optional. `'vertical'` or `'horizontal'`, the default is `'vertical'`. See [`orientation`](orientation.md).

**`options.reverseLayout`**

Optional. A boolean, converted by truthiness, the default is `false`. See [`reverseLayout`](reverselayout.md).

**`options.gapStrategy`**

Optional. `'none'` or `'moveItemsBetweenSpans'`, the default is `'moveItemsBetweenSpans'`. See [`gapStrategy`](gapstrategy.md).

**`options.fullSpanViewTypes`**

Optional. The `viewType` of items that span all the columns: an array or any other iterable, each element converted to a string with `String()`. The default is `[]`. See [`fullSpanViewTypes`](fullspanviewtypes.md).

A member whose value is `undefined` is the same as not given.

### Return value

A new `StaggeredGridLayoutManager` that isn't yet used by any list, and whose four layout values are all `null`.

### Exceptions

`spanCount`, `fullSpanViewTypes`, `orientation`, and `gapStrategy` are checked in turn.

**`TypeError`**

- options isn't an object, for example `2` was passed: `StaggeredGridLayoutManager: the options are not an object`.
- `spanCount` wasn't given, including when options wasn't passed or options is `null`: `StaggeredGridLayoutManager: spanCount is required`.
- `spanCount` isn't a finite number: `StaggeredGridLayoutManager: spanCount: expected a finite number, got "x"`.
- `fullSpanViewTypes` isn't an iterable: `StaggeredGridLayoutManager: fullSpanViewTypes: expected an array, got "header"`.
- `orientation` is wrong: `StaggeredGridLayoutManager: orientation has no value "diagonal"; expected one of: horizontal / vertical`.
- `gapStrategy` is wrong: `StaggeredGridLayoutManager: gapStrategy has no value "bad"; expected one of: none / moveItemsBetweenSpans`.

**`RangeError`**

`spanCount` is less than 1 after truncation: `StaggeredGridLayoutManager: spanCount: expected an integer not less than 1, got 0`.

## Examples

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2, fullSpanViewTypes: ['header'] });
console.log(lm.spanCount, lm.gapStrategy, lm.fullSpanViewTypes.join(','));
```

**Result**: The console prints `2 moveItemsBetweenSpans header`.

```js
try {
  // @ts-expect-error gapStrategy only accepts 'none' and 'moveItemsBetweenSpans'
  new StaggeredGridLayoutManager({ spanCount: 2, gapStrategy: 'bad' });
} catch (err) {
  console.log(String(err));
}
```

**Result**: The console prints `TypeError: StaggeredGridLayoutManager: gapStrategy has no value "bad"; expected one of: none / moveItemsBetweenSpans`.

## Corresponding Android API

`new StaggeredGridLayoutManager(int spanCount, int orientation)`. The parameters are written in an options object; `StaggeredGridLayoutManager.VERTICAL` and `HORIZONTAL` are written as `'vertical'` and `'horizontal'`. `reverseLayout` and `gapStrategy` correspond to the setters called after construction, and `fullSpanViewTypes` corresponds to `setFullSpan()` on the row's `LayoutParams`.

## See also

- [`StaggeredGridLayoutManager`](../staggered-grid-layout-manager.md)
