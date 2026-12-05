---
type: reference
native: "android.widget.TextView#setTextSize"
---

# `TextView`：`textSize` 属性

**`textSize`** 属性是文字的字号，单位是 dp，写的是系统字体大小为默认值时的大小。

## 值

数，0 或更大，可以是小数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`14`。
- [`fontScaling`](fontscaling.md) 是 `true`（默认）时，字号跟着用户在系统设置里调的字体大小放大缩小，从 Android 14 起放大不是按比例的，大字放大得少；是 `false` 时字号固定是这个 dp 数。
- 读回的是写进去的数，不随系统的字体大小变化。实际画字用的字号读 [`resolvedTextSize`](resolvedtextsize.md)。
- [`autoSize`](autosize.md) 不是 `null` 时，字号由它决定，`textSize` 不起作用；`autoSize` 改回 `null` 后 `textSize` 重新生效，包括开着时写进去的值。

### 写错时

- 不是有限的数（`'abc'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `textSize: expected a finite number, got "abc"`。
- 负数：抛 `RangeError`，比如 `textSize: -1 is negative; expected 0 or more`。
- 抛了之后值不变。字符串里的数照常转换：`'16'` 得到 16。

## 示例

```js
const title = new TextView();
title.text = '标题';
title.textSize = 28;
console.log(title.textSize);
```

**结果**：控制台输出 `28`。放进页面后，系统字体大小是默认值时，字画成 28 dp。

```js
const price = new TextView();
price.textSize = 30;
price.fontScaling = false;
```

**效果**：不管用户把系统字体调多大，`price` 的字都画成 30 dp。

## 对应的 Android API

`TextView.setTextSize(int unit, float size)` 和 `getTextSize()`。`fontScaling` 是 `true` 时相当于用 `COMPLEX_UNIT_SP` 设，`false` 时用 `COMPLEX_UNIT_DIP`。`getTextSize()` 返回的像素数对应 `resolvedTextSize`（换成了 dp）。

## 参见

- [`fontScaling`](fontscaling.md)：字号跟不跟着系统的字体大小
- [`resolvedTextSize`](resolvedtextsize.md)：实际画字用的字号
- [单位](../units.md#字号dp跟着系统字号)
