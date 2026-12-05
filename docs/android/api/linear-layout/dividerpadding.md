---
type: reference
native: "android.widget.LinearLayout#setDividerPadding"
---

# `LinearLayout`：`dividerPadding` 属性

**`dividerPadding`** 属性是分隔线两头各缩进多少，单位是 [dp](../units.md)。竖排时分隔线是横线，左右两头缩进；横排时是竖线，上下两头缩进。

## 值

一个数，dp，可以带小数。

- 可读：是。读回的是写进去的值，`4.5` 读回 `4.5`。
- 可写：是。视图自由时就能写，放进页面之后生效。
- 默认值：`0`。
- 写的值照 `Number()` 转：`null` 得到 0。

写错时（值不变）：

- 转不成有限的数抛 `TypeError`：`dividerPadding: expected a finite number, got NaN`。
- 负数抛 `RangeError`：`dividerPadding: -1 is negative`。

它只在 [`showDividers`](showdividers.md) 画出分隔线时才看得出来，而 `LinearLayout` 建出来不带分隔线的图形，所以写了之后屏幕上看不出变化。**未在真机验证。**

## 示例

```js
const list = new LinearLayout();
list.orientation = 'vertical';
list.showDividers = ['middle'];
list.dividerPadding = 16;
console.log(list.dividerPadding);
```

**结果**：控制台输出 `16`。

## 对应的 Android API

`LinearLayout.setDividerPadding(int)` 和 `getDividerPadding()`。Java 的单位是像素，这里是 dp。

## 参见

- [`showDividers`](showdividers.md)：在哪画分隔线
