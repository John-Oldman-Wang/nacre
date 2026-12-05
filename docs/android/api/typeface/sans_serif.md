---
type: reference
native: "android.graphics.Typeface#SANS_SERIF"
---

# `Typeface.SANS_SERIF` 静态属性

**`Typeface.SANS_SERIF`** 静态属性是系统的无衬线字体，常规粗细，不是斜体。无衬线字体的笔画末端没有装饰性的小角，粗细均匀。

## 值

一个 [`Typeface`](../typeface.md)。

- 可读：是。每次读到同一个对象。
- 可写：否。给它赋值抛 `TypeError`。
- 和 [`Typeface.DEFAULT`](default.md) 是同一个对象：`Typeface.SANS_SERIF === Typeface.DEFAULT` 是 `true`。所以 `weight` 是 `400`，`isItalic` 是 `false`。
- 它在 App 运行期间不变，没有变化通知。

## 示例

```js
const label = new TextView();
label.typeface = Typeface.SANS_SERIF;
console.log(label.typeface === Typeface.DEFAULT);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`Typeface.SANS_SERIF`。

## 参见

- [`Typeface.create()`](create.md)：`Typeface.create('sans-serif')` 按名字拿这个字体族
- [`Typeface.SERIF`](serif.md)、[`Typeface.MONOSPACE`](monospace.md)：另外两个系统字体
