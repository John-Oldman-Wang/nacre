---
type: reference
native: "android.widget.ImageView#setBaseline"
---

# `ImageView`：`baseline` 属性

**`baseline`** 属性是图的基线到视图顶边的距离，单位是 [dp](../units.md)。基线是一行文字排列时所依的那条水平线：`a`、`x` 这类字母的底部落在它上面。按基线对齐的横排（[`isBaselineAligned`](../linear-layout/isbaselinealigned.md) 是 `true` 的横排 [`LinearLayout`](../linear-layout.md)）把图挪到这条线和旁边文字的基线对齐的位置，图标和文字就排在一条线上。

## 值

0 或更大的数，可以是小数；或者 `null`。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时也能写，放进页面之后生效。
- 默认值：`null`：图没有基线。按基线对齐的横排不按基线摆它，它排在这一行的顶上。
- 写数时，图从视图顶边往下这么多 dp 的那条线落在文字的基线上。实测：写 `8`，图的顶边在旁边文字的基线上方 8 dp。
- 从视图的顶边量起，算进 [`paddingTop`](../view/paddingtop.md)。
- [`baselineAlignBottom`](baselinealignbottom.md) 是 `true` 时以它为准，这里写的值不起作用。
- 只有 JS 自己会改它，所以没有变化事件。

### 写错时

- 负数：抛 `RangeError`，比如 `baseline: -1 is negative`。
- 不是有限的数（`'abc'`、`NaN`）：抛 `TypeError`，比如 `baseline: expected a finite number, got "abc"`。
- 抛了之后值不变。`undefined` 等于 `null`。字符串里的数照常转换：`'8'` 得到 8。

## 示例

```js
const row = new LinearLayout();
const label = new TextView();
label.text = 'Mg';
label.textSize = 30;
const icon = new ImageView();
icon.drawable = new ColorDrawable('#0000ff');
icon.layout = { width: 20, height: 20 };
icon.baseline = 8;
row.addView(label);
row.addView(icon);
console.log(icon.baseline);
```

**结果**：控制台输出 `8`。`row` 放进页面后，蓝色方块从顶边往下 8 dp 的那条线和 `Mg` 的基线对齐。

## 对应的 Android API

`ImageView.setBaseline(int)` 和 `getBaseline()`。Java 的单位是像素，没有基线写 -1；这里的单位是 dp，没有基线写 `null`。Java 的 `getBaseline()` 在 `baselineAlignBottom` 是 `true` 时读到视图的高；这里读回写进去的值。

## 参见

- [`baselineAlignBottom`](baselinealignbottom.md)：把图的底边当成基线
- [`LinearLayout`：`isBaselineAligned`](../linear-layout/isbaselinealigned.md)：横排是否按基线对齐
- [`TextView`：`baseline`](../text-view/baseline.md)：文字视图的基线在哪
