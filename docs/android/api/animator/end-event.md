---
type: reference
native: "android.animation.Animator$AnimatorListener#onAnimationEnd"
---

# `Animator`：`end` 事件

**`end`** 事件在 animator 的一次播放结束时派发，不管是播到头、跳到终点还是被取消。

## 语法

```
animator.addEventListener('end', (event) => { })
```

## 事件对象

[`Event`](../../../api/event.md)。`target` 是这个 animator，不能取消，不带别的数据。

## 什么时候派发

- 播到头（包括重复的遍数都播完）。
- 调了 [`end()`](end.md)。
- 调了 [`cancel()`](cancel.md)：先派发 [`cancel`](cancel-event.md)，再派发 `end`。
- `ObjectAnimator` 的目标视图在播放中离开了页面（从树上拿下来，或者页面被销毁）：先派发 `cancel`，再派发 `end`。
- [`repeatCount`](../value-animator/repeatcount.md) 是 `Infinity` 的，不取消就一直不派发。
- 在稍后派发。监听器执行时 [`isRunning`](../value-animator/isrunning.md) 已经是 `false`。

一个 animator 可以播放很多次，每一次结束都派发一次 `end`。只想在下一次结束时做一件事，加监听器时写 `{ once: true }`。

`ObjectAnimator` 每次 `end` 时，目标视图上那个属性在 JS 里读到的值已经对上：播到头的是终点的值，被取消的是取消那一刻的值。

## 示例

```js
const grow = new ValueAnimator({ values: [0, 1], duration: 300 });
grow.addEventListener('cancel', () => { console.log('被取消'); });
grow.addEventListener('end', () => { console.log('结束', grow.animatedValue); }, { once: true });
grow.start();
```

**结果**：300 毫秒后控制台输出 `结束 1`。播放中调 `grow.cancel()` 的话，先输出 `被取消`，再输出 `结束` 和停下时的值。

## 对应的 Android API

`Animator.AnimatorListener.onAnimationEnd()`。

## 参见

- [`cancel`](cancel-event.md) 事件：分清是不是被取消的
- [事件的顺序](../animator.md#事件的顺序)
