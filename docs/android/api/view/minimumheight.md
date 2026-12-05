---
type: reference
native: "android.view.View#setMinimumHeight"
---

# `View`：`minimumHeight` 属性

**`minimumHeight`** 属性是视图的最小高度，单位是 [dp](../units.md)。视图的高度由内容决定时（[`layout`](layout.md) 的 `height` 是 `'wrapContent'`），量出来不会小于它。

## 值

一个数，dp，可以带小数。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时就能写，放进页面之后生效；在页面上写了，系统重新排版。
- 默认值：`0`。
- 写的值照 `Number()` 转：`'12'` 得到 12，`null` 得到 0。

写错时：

- 转不成有限的数（`undefined`、`'abc'`、`NaN`）抛 `TypeError`：`minimumHeight: expected a finite number, got undefined`，值不变。
- 负数抛 `RangeError`：`minimumHeight: -1 is negative`，值不变。

什么时候起作用：

- `layout.height` 是 `'wrapContent'`、内容比它矮时，视图是这么高。
- `layout.height` 写了具体的 dp 或 `'matchParent'` 时不起作用，按写的来。
- 普通的 `View` 没有内容，`'wrapContent'` 会占满父视图给的全部空间，这时它也看不出来。它主要用在 [`TextView`](../text-view.md) 上：文字很短时，用文字做的按钮也有个最小高度。
- [`measure()`](measure.md) 不限高度时，普通的 `View` 量出来就是最小高度。

## 示例

```js
const tag = new TextView();
tag.minimumWidth = 40;
tag.minimumHeight = 32;
tag.layout = { width: 'wrapContent', height: 'wrapContent' };
console.log(tag.minimumHeight);
```

**效果**：控制台输出 `32`。`tag` 放进页面后，文字是空的也有 40 × 32 dp 大；文字放不下时照文字变高。

```js
const box = new View();
try {
  box.minimumHeight = -1;
} catch (err) {
  console.log(err instanceof RangeError, box.minimumHeight);
}
```

**结果**：控制台输出 `true 0`：负数被拒绝，值还是默认的 0。

## 对应的 Android API

`View.setMinimumHeight(int)` 和 `getMinimumHeight()`。Java 的单位是像素，这里是 dp。

## 参见

- [`minimumWidth`](minimumwidth.md)：最小宽度
- [`layout`](layout.md)：视图在父视图里要多大
- [`measure()`](measure.md)：按条件量一次
