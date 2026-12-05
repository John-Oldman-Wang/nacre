---
type: reference
native: "android.animation.Animator$AnimatorPauseListener#onAnimationPause"
---

# `Animator`：`pause` 事件

**`pause`** 事件在 animator 被 [`pause()`](pause.md) 暂停时派发。

## 语法

```
animator.addEventListener('pause', (event) => { })
```

## 事件对象

[`Event`](../../../api/event.md)。`target` 是这个 animator，不能取消，不带别的数据。

## 什么时候派发

- 播放中调了 `pause()` 之后，在稍后派发。
- 监听器执行时 [`isPaused`](../value-animator/ispaused.md) 是 `true`，除非这之间已经调了 `resume()`。

## 示例

```js
const slow = new ValueAnimator({ values: [0, 1], duration: 2000 });
slow.addEventListener('pause', () => { console.log('暂停在', slow.animatedValue); });
slow.start();
setTimeout(() => { slow.pause(); }, 500);
```

**结果**：0.5 秒后控制台输出 `暂停在` 和当时的值（0 到 1 之间）。

## 对应的 Android API

`Animator.AnimatorPauseListener.onAnimationPause()`。

## 参见

- [`resume`](resume-event.md) 事件
