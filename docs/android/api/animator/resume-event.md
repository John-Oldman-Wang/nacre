---
type: reference
native: "android.animation.Animator$AnimatorPauseListener#onAnimationResume"
---

# `Animator`：`resume` 事件

**`resume`** 事件在暂停的 animator 被 [`resume()`](resume.md) 继续播放时派发。

## 语法

```
animator.addEventListener('resume', (event) => { })
```

## 事件对象

[`Event`](../../../api/event.md)。`target` 是这个 animator，不能取消，不带别的数据。

## 什么时候派发

- 暂停中调了 `resume()` 之后，在稍后派发。暂停和继续依次派发 [`pause`](pause-event.md)、`resume`。

## 示例

```js
const slow = new ValueAnimator({ values: [0, 1], duration: 2000 });
slow.addEventListener('resume', () => { console.log('继续'); });
slow.start();
setTimeout(() => { slow.pause(); }, 500);
setTimeout(() => { slow.resume(); }, 1000);
```

**结果**：1 秒后控制台输出 `继续`。

## 对应的 Android API

`Animator.AnimatorPauseListener.onAnimationResume()`。

## 参见

- [`pause`](pause-event.md) 事件
