---
type: reference
native: "android.widget.ImageView#setMaxWidth"
---

# `ImageView`：`maxWidth` 属性

**`maxWidth`** 属性是 [`adjustViewBounds`](adjustviewbounds.md) 按图的比例调整视图大小时，视图最多能有多宽，单位是 [dp](../units.md)。

## 值

数，0 或更大，可以是小数；或者 `null`。

- 可读：是。读回的是写进去的 dp 数。
- 可写：是。视图自由时也能写。
- 默认值：`null`，不限宽度。
- 只在 `adjustViewBounds` 是 `true` 时起作用。是 `false` 时写了也不影响排版。
- 宽度被它限住时，高度按图的宽高比跟着变小。
- 交给系统时按四舍五入换成整数像素，不是 0 的值至少是 1 像素。见[单位](../units.md#小数)。

在 Pixel 6（Android 17）上实测：一张 400 × 300 像素、[`density`](../bitmap/density.md) 是 160 的图，`adjustViewBounds` 是 `true`、`maxWidth` 是 50，宽高都是 `'wrapContent'` 时，视图排出来是 49.90 × 37.33 dp：宽是 50 dp 取整成整数像素的结果，高按图的 4:3 跟着宽变小。

### 写错时

- 不是有限的数（`'abc'`、`NaN`）：抛 `TypeError`，比如 `maxWidth: expected a finite number, got "abc"`。
- 负数：抛 `RangeError`，比如 `maxWidth: expected a number not less than 0, got -1`。
- 抛了之后值不变。字符串里的数照常转换：`'50'` 得到 50。`undefined` 等于 `null`。

## 示例

```js
const thumb = new ImageView();
thumb.layout = { width: 'wrapContent', height: 'wrapContent' };
thumb.adjustViewBounds = true;
thumb.maxWidth = 120;
console.log(thumb.maxWidth);
```

**结果**：控制台输出 `120`。放进页面、写好 `drawable` 后，图本来比 120 dp 宽时，视图宽 120 dp，高按比例缩小。

## 对应的 Android API

`ImageView.setMaxWidth(int)` 和 `getMaxWidth()`。Java 的单位是像素，这里是 dp；Java 用 `Integer.MAX_VALUE` 表示不限，这里是 `null`。

## 参见

- [`maxHeight`](maxheight.md)：限制高度
- [`adjustViewBounds`](adjustviewbounds.md)：按图的比例调整视图大小
