---
type: reference
native: "android.animation.ValueAnimator#isRunning"
---

# `ValueAnimator`：`isRunning` 属性

**`isRunning`** 只读属性表示动画此刻是不是正在播放。等 [`startDelay`](startdelay.md) 的期间不算。

## 值

布尔值。

- 可读：是。每次读都是系统此刻的值。
- 可写：否。给它赋值抛 `TypeError`。
- `true`：已经开始，等完了延迟，还没结束。
- `false`：还没开始、还在等延迟、已经播完或被取消。
- [`end`](../animator/end-event.md) 事件的监听器里读，已经是 `false`。

## 示例

```js
const slow = new ValueAnimator({ values: [0, 1], duration: 2000 });
console.log(slow.isRunning);
slow.start();
setTimeout(() => { console.log(slow.isRunning); }, 100);
```

**结果**：控制台先输出 `false`，100 毫秒后输出 `true`。

## 对应的 Android API

`ValueAnimator.isRunning()`。

## 参见

- [`isStarted`](isstarted.md)：等延迟时也算开始了
- [`isPaused`](ispaused.md)
