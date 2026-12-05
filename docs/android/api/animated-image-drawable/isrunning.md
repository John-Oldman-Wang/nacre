---
type: reference
native: "android.graphics.drawable.AnimatedImageDrawable#isRunning"
---

# `AnimatedImageDrawable`：`isRunning` 属性

**`isRunning`** 只读属性表示动图是不是正在播放。

## 值

布尔值。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 刚解码出来是 `false`。
- 播放期间是 `true`。
- 调 [`stop()`](stop.md) 之后马上是 `false`。
- 按 [`repeatCount`](repeatcount.md) 播完最后一遍之后是 `false`。
- 变化时派发事件：开始时 [`animationstart`](animationstart-event.md)，停下时 [`animationend`](animationend-event.md)。

## 示例

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
if (d instanceof AnimatedImageDrawable) {
  console.log(d.isRunning);
  d.stop();
  console.log(d.isRunning);
}
```

**结果**：控制台先输出 `false`，再输出 `false`。刚解出来没有在播。

## 对应的 Android API

`AnimatedImageDrawable.isRunning()`。Java 是方法，这里是只读属性。

## 参见

- [`start()`](start.md)、[`stop()`](stop.md)
- [`animationstart`](animationstart-event.md)、[`animationend`](animationend-event.md)
