---
type: reference
native: "android.animation.ValueAnimator#isPaused"
---

# `ValueAnimator`：`isPaused` 属性

**`isPaused`** 只读属性表示动画是不是被 [`pause()`](../animator/pause.md) 暂停着。

## 值

布尔值。

- 可读：是。每次读都是系统此刻的值。
- 可写：否。给它赋值抛 `TypeError`。
- 默认值：`false`。
- 调完 `pause()` 马上是 `true`；调完 [`resume()`](../animator/resume.md) 马上是 `false`。

## 示例

```js
const slow = new ValueAnimator({ values: [0, 1], duration: 2000 });
slow.start();
setTimeout(() => {
  slow.pause();
  console.log(slow.isPaused);
  slow.resume();
  console.log(slow.isPaused);
}, 100);
```

**结果**：控制台先输出 `true`，再输出 `false`。

## 对应的 Android API

`Animator.isPaused()`。

## 参见

- [`pause`](../animator/pause-event.md)、[`resume`](../animator/resume-event.md) 事件
