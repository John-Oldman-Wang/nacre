---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#LinearLayoutManager(Context, int, boolean)"
---

# `LinearLayoutManager()` constructor

The **`LinearLayoutManager()`** constructor creates a [`LinearLayoutManager`](../linear-layout-manager.md): a layout manager that arranges the list's items in a column or a row.

## Syntax

```
new LinearLayoutManager()
new LinearLayoutManager({ orientation, reverseLayout, stackFromEnd, initialPrefetchItemCount, recycleChildrenOnDetach, smoothScrollbarEnabled })
```

### Parameters

Every member of options can be left out, and takes its default when not given. Each corresponds to the property of the same name; see that property's page for what it means.

**`options.orientation`**

`'vertical'` (a column) or `'horizontal'` (a row). The default is `'vertical'`. See [`orientation`](orientation.md).

**`options.reverseLayout`**

A boolean, converted by truthiness. The default is `false`. See [`reverseLayout`](reverselayout.md).

**`options.stackFromEnd`**

A boolean, converted by truthiness. The default is `false`. See [`stackFromEnd`](stackfromend.md).

**`options.initialPrefetchItemCount`**

An integer, 0 or greater; a fractional number is truncated toward zero. The default is `2`. See [`initialPrefetchItemCount`](initialprefetchitemcount.md).

**`options.recycleChildrenOnDetach`**

A boolean, converted by truthiness. The default is `false`. See [`recycleChildrenOnDetach`](recyclechildrenondetach.md).

**`options.smoothScrollbarEnabled`**

A boolean, converted by truthiness. The default is `true`. See [`smoothScrollbarEnabled`](smoothscrollbarenabled.md).

A member whose value is `undefined` is the same as not given. When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

A new `LinearLayoutManager` that isn't yet used by any list, and whose four layout values are all `null`.

### Exceptions

**`TypeError`**

- options isn't an object, for example `5` was passed: `LinearLayoutManager: the options are not an object`.
- `orientation` isn't `'vertical'` or `'horizontal'`: `LinearLayoutManager: orientation has no value "diagonal"; expected one of: horizontal / vertical`.
- `initialPrefetchItemCount` isn't a finite number: `LinearLayoutManager: initialPrefetchItemCount: expected a finite number, got "x"`.

**`RangeError`**

`initialPrefetchItemCount` is negative after truncation: `LinearLayoutManager: initialPrefetchItemCount: expected an integer not less than 0, got -1`.

## Examples

```js
const column = new LinearLayoutManager();
const row = new LinearLayoutManager({ orientation: 'horizontal', reverseLayout: true });
console.log(column.orientation, row.orientation, row.reverseLayout);
```

**Result**: The console prints `vertical horizontal true`.

```js
try {
  // @ts-expect-error orientation only accepts 'horizontal' and 'vertical'
  new LinearLayoutManager({ orientation: 'diagonal' });
} catch (err) {
  console.log(String(err));
}
```

**Result**: The console prints `TypeError: LinearLayoutManager: orientation has no value "diagonal"; expected one of: horizontal / vertical`.

## Corresponding Android API

`new LinearLayoutManager(Context context, int orientation, boolean reverseLayout)` and `new LinearLayoutManager(Context context)`. No `Context` is passed. The parameters and the setters you would call afterward are all written in one options object; `RecyclerView.VERTICAL` and `HORIZONTAL` are written as `'vertical'` and `'horizontal'`.

## See also

- [`LinearLayoutManager`](../linear-layout-manager.md)
- [`layoutManager`](../recycler-view/layoutmanager.md): hand it to a list
