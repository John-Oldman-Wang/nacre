---
type: reference
native: "android.view.MotionEvent#getDownTime"
---

# `MotionEvent`：`downTime` 属性

**`downTime`** 只读属性是这一段手势里第一根手指按下的时刻，单位是毫秒，和 `performance.now()` 用同一个时钟。

## 值

数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 同一段手势（从第一根手指按下，到最后一根手指抬起或 `touchcancel`）的每个事件，`downTime` 都相同。
- 第一根手指的 `touchstart` 里，`downTime` 等于 [`eventTime`](eventtime.md)。
- 和 `performance.now()` 是同一个时钟，可以直接相减，算出按下之后过了多久。
- 精确到毫秒，可能带小数。
- 用 [`new MotionEvent()`](constructor.md) 创建时没给，是 `0`。

在 Pixel 6（Android 17）上实测：验收脚本发出点击请求时 `performance.now()` 是 59248，读到的 `downTime` 是 62680，JS 收到事件时是 62688。

## 示例

```js
const button = new TextView();
button.text = '按住我';
button.addEventListener('touchend', (e) => {
  console.log('按了', Math.round(e.eventTime - e.downTime), '毫秒');
  console.log('抬起之后', Math.round(performance.now() - e.eventTime), '毫秒才执行到这里');
});
```

**效果**：`button` 放进页面后，按下再抬起，控制台输出按了多久，以及抬起之后过了多久回调才执行。

## 对应的 Android API

`MotionEvent.getDownTime()`。Java 的时刻是 `SystemClock.uptimeMillis()` 的时钟；这里换成了 `performance.now()` 的时钟。

## 参见

- [`eventTime`](eventtime.md)
- [`performance`](../../../api/performance.md)
