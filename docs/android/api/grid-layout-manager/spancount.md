---
type: reference
native: "androidx.recyclerview.widget.GridLayoutManager#setSpanCount"
---

# `GridLayoutManager`：`spanCount` 属性

**`spanCount`** 属性是网格每行几格。横着排时是每列几格。

## 值

整数，1 或更大。

- 可读：是。
- 可写：是。随时能写，读回的是取整之后的值。值按 `Number()` 转换，小数向零取整：`'4'` 得到 4。
- 默认值：没有。构造时必须给。
- 列表没有左右内边距、格子的宽写成 `'matchParent'` 时，每格的宽是列表宽度除以 `spanCount`。一行和这一行里最高的格子一样高。
- 用着它的列表在页面上时，改了马上重新排。
- 一项占几格由 [`spanSizes`](spansizes.md) 决定。`spanSizes` 里比 `spanCount` 大的值按占满一行排。

在 Pixel 6（Android 17）上：`spanCount` 是 3 时，每格是列表宽度的三分之一，第 4 项排在第二行的开头；列表在页面上时改成 2，马上变成两格一行。

### 写错时

- 不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `spanCount: expected a finite number, got "x"`。
- 取整之后小于 1：抛 `RangeError`，比如 `spanCount: expected an integer not less than 1, got 0`。
- 抛了之后值不变。

## 示例

```js
const grid = new GridLayoutManager({ spanCount: 3 });
const list = new RecyclerView();
list.layoutManager = grid;
grid.spanCount = 2;
console.log(grid.spanCount);
```

**结果**：控制台输出 `2`。`list` 在页面上时，网格马上变成两格一行。

## 对应的 Android API

`GridLayoutManager.setSpanCount(int)` 和 `getSpanCount()`。

## 参见

- [`spanSizes`](spansizes.md)：一项占几格
