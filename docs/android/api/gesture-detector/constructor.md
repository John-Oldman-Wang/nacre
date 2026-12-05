---
type: reference
native: "android.view.GestureDetector#GestureDetector(Context, GestureDetector.OnGestureListener)"
---

# `GestureDetector()` 构造函数

**`GestureDetector()`** 构造函数创建一个 [`GestureDetector`](../gesture-detector.md)：还没挂在任何视图上，也没有监听器。

## 语法

```
new GestureDetector()
```

### 参数

无。多传的参数被忽略。

### 返回值

一个新的 `GestureDetector`。[`view`](view.md) 是 `null`，[`isLongpressEnabled`](islongpressenabled.md) 是 `true`。

### 异常

不带 `new`，当成函数调用：抛 `TypeError`。

## 说明

建出来之后，加监听器、写 `view`，顺序没有关系。视图放进页面之后，识别器开始认这个视图上的手势。

JS 的类可以继承 `GestureDetector`，`new` 子类得到的也是能用的识别器。

## 示例

```js
const card = new TextView();
card.text = '按住我';
const detector = new GestureDetector();
detector.addEventListener('longpress', () => {
  console.log('长按');
});
detector.view = card;
console.log(detector.view === card, detector.isLongpressEnabled);
```

**结果**：控制台先输出 `true true`。`card` 放进页面后，按住它不动，过了 [`ViewConfiguration.longPressTimeout`](../view-configuration/longpresstimeout.md)（Pixel 6 上是 400 毫秒），控制台输出 `长按`。

## 对应的 Android API

`new GestureDetector(context, listener)`。JS 里不传 `Context` 和监听器对象：监听器用 `addEventListener()` 加；识别器在它的视图放进哪个页面，就用哪个页面的阈值。

## 参见

- [`view`](view.md)：挂到视图上
- [`GestureDetector`](../gesture-detector.md)：有哪些事件
