---
type: reference
native: "android.graphics.Typeface#isItalic"
---

# `Typeface`：`isItalic` 属性

**`isItalic`** 只读属性表示字体是不是斜体。

## 值

布尔值。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- `true`：斜体，字向右倾斜。
- `false`：正体。[`Typeface.DEFAULT`](default.md) 是 `false`。
- [`Typeface.create()`](create.md) 给了 `italic` 的，读到的就是给的值；没给的，照作为基础的那个字体。
- [`Typeface.createFromAsset()`](createfromasset.md) 读出来的字体是不是斜体，由字体文件决定。
- 字体对象不可变，这个值不会变，没有变化通知。

## 示例

```js
const serifItalic = Typeface.create('serif', { italic: true });
console.log(Typeface.DEFAULT.isItalic, serifItalic.isItalic);
```

**结果**：控制台输出 `false true`。

```js
const italic = Typeface.create(null, { weight: 300, italic: true });
const heavier = Typeface.create(italic, { weight: 900 });
console.log(heavier.isItalic, heavier.weight);
```

**结果**：控制台输出 `true 900`。只换了粗细，斜体照 `italic` 的。

## 对应的 Android API

`Typeface.isItalic()`。

## 参见

- [`weight`](weight.md)：粗细
- [`Typeface.create()`](create.md)：拿一个斜体的字体
