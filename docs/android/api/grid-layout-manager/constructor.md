---
type: reference
native: "androidx.recyclerview.widget.GridLayoutManager#GridLayoutManager(Context, int, int, boolean)"
---

# `GridLayoutManager()` 构造函数

**`GridLayoutManager()`** 构造函数创建一个 [`GridLayoutManager`](../grid-layout-manager.md)：把列表的项排成网格的排列方式。

## 语法

```
new GridLayoutManager({ spanCount })
new GridLayoutManager({ spanCount, spanSizes, orientation, reverseLayout, stackFromEnd, initialPrefetchItemCount, recycleChildrenOnDetach, smoothScrollbarEnabled })
```

### 参数

**`options.spanCount`**

必填。每行几格（横着排时每列几格），1 或更大的整数，值按 `Number()` 转换，小数向零取整。见 [`spanCount`](spancount.md)。

**`options.spanSizes`**

可选。每种项占几格：一个对象，键是 `viewType`，值是 1 或更大的整数。默认 `{}`，所有项都占一格。见 [`spanSizes`](spansizes.md)。

**`options.orientation`**、**`options.reverseLayout`**、**`options.initialPrefetchItemCount`**、**`options.recycleChildrenOnDetach`**、**`options.smoothScrollbarEnabled`**

可选，和 [`LinearLayoutManager()`](../linear-layout-manager/constructor.md) 的同名成员一样，默认值也一样。

**`options.stackFromEnd`**

可选，继承自 `LinearLayoutManager`。只能是 `false`（默认值）；传 `true` 抛 `TypeError`（`GridLayoutManager` 不支持 `stackFromEnd`）。

值是 `undefined` 的成员等于没给。

### 返回值

一个新的 `GridLayoutManager`，还没有被任何列表用着。

### 异常

先查 `spanCount`，再查 `spanSizes`，最后查继承来的那几项。

**`TypeError`**

- options 不是对象，比如传了 `3`：`GridLayoutManager: the options are not an object`。
- 没给 `spanCount`，包括没传 options、options 是 `null`：`GridLayoutManager: spanCount is required`。
- `spanCount` 不是有限的数：`GridLayoutManager: spanCount: expected a finite number, got "x"`。
- `spanSizes` 不是对象：`GridLayoutManager: spanSizes: expected an object mapping view types to span sizes, got "x"`。
- `spanSizes` 的某个值不是有限的数：`GridLayoutManager: spanSizes.header: expected a finite number, got "abc"`。
- `orientation` 写错：`GridLayoutManager: orientation has no value "diagonal"; expected one of: horizontal / vertical`。
- `stackFromEnd` 是 `true`：`GridLayoutManager: stackFromEnd is not supported on GridLayoutManager; use reverseLayout instead`。
- `initialPrefetchItemCount` 不是有限的数：`GridLayoutManager: initialPrefetchItemCount: expected a finite number, got "x"`。

**`RangeError`**

- `spanCount` 取整之后小于 1：`GridLayoutManager: spanCount: expected an integer not less than 1, got 0`。
- `spanSizes` 的某个值取整之后小于 1：`GridLayoutManager: spanSizes.header: expected an integer not less than 1, got 0`。
- `initialPrefetchItemCount` 取整之后是负数：`GridLayoutManager: initialPrefetchItemCount: expected an integer not less than 0, got -1`。

## 示例

```js
const grid = new GridLayoutManager({ spanCount: 4, spanSizes: { header: 4 } });
console.log(grid.spanCount, grid.spanSizes.header, grid.orientation);
```

**结果**：控制台输出 `4 4 vertical`。

```js
try {
  new GridLayoutManager({ spanCount: 0 });
} catch (err) {
  console.log(String(err));
}
```

**结果**：控制台输出 `RangeError: GridLayoutManager: spanCount: expected an integer not less than 1, got 0`。

## 对应的 Android API

`new GridLayoutManager(Context context, int spanCount, int orientation, boolean reverseLayout)` 和 `new GridLayoutManager(Context context, int spanCount)`。不传 `Context`，参数都写进一个 options 对象。`spanSizes` 对应构造之后再调的 `setSpanSizeLookup()`。

## 参见

- [`GridLayoutManager`](../grid-layout-manager.md)
- [`LinearLayoutManager()`](../linear-layout-manager/constructor.md)：继承来的那几项
