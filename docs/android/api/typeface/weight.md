---
type: reference
native: "android.graphics.Typeface#getWeight"
---

# `Typeface`：`weight` 属性

**`weight`** 只读属性是字体的粗细，1 到 1000 的整数，数越大越粗。

## 值

数，1 到 1000 的整数。400 是常规，700 是粗体。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- [`Typeface.DEFAULT`](default.md) 是 `400`。
- [`Typeface.create()`](create.md) 给了 `weight` 的，读到的就是给的数；没给的，照作为基础的那个字体。
- [`Typeface.createFromAsset()`](createfromasset.md) 读出来的字体，粗细由字体文件决定。
- 字体对象不可变，这个值不会变，没有变化通知。

## 示例

```js
const light = Typeface.create(null, { weight: 300 });
console.log(Typeface.DEFAULT.weight, light.weight);
```

**结果**：控制台输出 `400 300`。

```js
const label = new TextView();
const tf = label.typeface;
if (tf !== null) {
  label.typeface = Typeface.create(tf, { weight: tf.weight + 300 });
}
console.log(label.typeface?.weight);
```

**结果**：控制台输出 `700`。`label` 原来用的是 `Typeface.DEFAULT`，粗细在它的 400 上加了 300。

## 对应的 Android API

`Typeface.getWeight()`。

## 参见

- [`Typeface`](../typeface.md#粗细)：粗细的取值
- [`isItalic`](isitalic.md)：是不是斜体
- [`Typeface.create()`](create.md)：拿一个指定粗细的字体
