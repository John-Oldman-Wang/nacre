---
type: reference
native: "android.graphics.Typeface#DEFAULT"
---

# `Typeface.DEFAULT` 静态属性

**`Typeface.DEFAULT`** 静态属性是系统默认的字体：默认字体族的常规粗细，不是斜体。

## 值

一个 [`Typeface`](../typeface.md)。

- 可读：是。每次读到同一个对象。
- 可写：否。给它赋值抛 `TypeError`。
- [`weight`](weight.md) 是 `400`，[`isItalic`](isitalic.md) 是 `false`。
- 和 [`Typeface.SANS_SERIF`](sans_serif.md) 是同一个对象：`Typeface.DEFAULT === Typeface.SANS_SERIF` 是 `true`。
- [`TextView`](../text-view.md) 的 [`typeface`](../text-view/typeface.md) 没写过时就是它。
- 它在 App 运行期间不变，没有变化通知。

## 示例

```js
const label = new TextView();
console.log(label.typeface === Typeface.DEFAULT, Typeface.DEFAULT.weight);
```

**结果**：控制台输出 `true 400`。

```js
const bold = Typeface.create(Typeface.DEFAULT, { weight: 700 });
console.log(bold.weight, bold.isItalic);
```

**结果**：控制台输出 `700 false`。`bold` 是默认字体族的粗体。

## 对应的 Android API

`Typeface.DEFAULT`。

## 参见

- [`Typeface.create()`](create.md)：以它为基础换粗细、斜体
- [`TextView`：`typeface`](../text-view/typeface.md)
