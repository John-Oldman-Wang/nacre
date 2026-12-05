---
type: reference
native: "android.animation.Animator$AnimatorListener#onAnimationCancel"
---

# `Animator`：`cancel` 事件

**`cancel`** 事件在 animator 的一次播放被取消时派发，紧接着派发 [`end`](end-event.md)。

## 语法

```
animator.addEventListener('cancel', (event) => { })
```

## 事件对象

[`Event`](../../../api/event.md)。`target` 是这个 animator，不能取消，不带别的数据。

## 什么时候派发

- 播放中调了 [`cancel()`](cancel.md)。
- `ObjectAnimator` 的目标视图在播放中离开了页面：从树上拿下来，或者页面被销毁。
- 在稍后派发，总在同一次播放的 `end` 之前。
- 调 [`end()`](end.md) 跳到终点不派发它。

## 示例

```js
const hold = new ValueAnimator({ values: [0, 1], duration: 2000 });
let cancelled = false;
hold.addEventListener('cancel', () => { cancelled = true; });
hold.addEventListener('end', () => {
  console.log(cancelled ? '被取消了' : '播完了');
  cancelled = false;
});
hold.start();
setTimeout(() => { hold.cancel(); }, 500);
```

**结果**：0.5 秒后控制台输出 `被取消了`。

## 对应的 Android API

`Animator.AnimatorListener.onAnimationCancel()`。

## 参见

- [`end`](end-event.md) 事件
