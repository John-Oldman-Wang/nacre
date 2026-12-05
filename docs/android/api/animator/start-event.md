---
type: reference
native: "android.animation.Animator$AnimatorListener#onAnimationStart"
---

# `Animator`：`start` 事件

**`start`** 事件在 animator 的一次播放开始时派发。

## 语法

```
animator.addEventListener('start', (event) => { })
```

## 事件对象

[`Event`](../../../api/event.md)。`target` 是这个 animator，不能取消，不带别的数据。

## 什么时候派发

- 调 [`start()`](start.md) 或 [`reverse()`](../value-animator/reverse.md) 开始一次播放之后。
- 还没开始就调 [`end()`](end.md) 时，在 `end` 之前派发一次。
- 在调用的那一行之后才派发，不在 `start()` 里当场派发。
- 每播放一次派发一次。重复（`repeatCount` 大于 0）不再派发 `start`，派发 [`repeat`](repeat-event.md)。

## 示例

```js
const move = new ValueAnimator({ values: [0, 1] });
move.addEventListener('start', () => { console.log('开始', move.isStarted); });
move.start();
```

**结果**：控制台输出 `开始 true`。

## 对应的 Android API

`Animator.AnimatorListener.onAnimationStart()`。

## 参见

- [`end`](end-event.md) 事件
- [事件的顺序](../animator.md#事件的顺序)
