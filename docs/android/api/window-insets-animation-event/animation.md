---
type: reference
native: "android.view.WindowInsetsAnimation.Callback#onStart"
---

# `WindowInsetsAnimationEvent`：`animation` 属性

**`animation`** 只读属性是这个事件说的那一次窗口边衬动画。

## 值

一个 [`WindowInsetsAnimation`](../window-insets-animation.md)，或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 运行时派发的事件总是带着它，不会是 `null`。用 [`new`](constructor.md) 创建时没给，是 `null`。
- 同一次动画的 `windowinsetsanimationprepare`、`windowinsetsanimationstart`、`windowinsetsanimationend`，以及中间每一帧的 [`animations`](../window-insets-animation-progress-event/animations.md)，拿到的是同一个对象，可以用 `===` 比较，也可以拿它当 `Map`、`Set` 的键。
- 它的 `fraction`、`interpolatedFraction`、`alpha` 在每个事件派发之前更新成那一刻的值。要留下某一刻的值，把数抄出来，不要只留着对象。
- 在 `windowinsetsanimationprepare` 里它的 [`lowerBound`](../window-insets-animation/lowerbound.md)、[`upperBound`](../window-insets-animation/upperbound.md) 是 `null`，`windowinsetsanimationstart` 起才有值。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @type {WindowInsetsAnimation | null} */
  let current = null;
  activity.addEventListener('windowinsetsanimationprepare', (ev) => {
    current = ev.animation;
  });
  activity.addEventListener('windowinsetsanimationend', (ev) => {
    console.log('同一次动画', ev.animation === current);
  });
});
```

**结果**：放一个输入框在页面上，点它弹出键盘，动画结束时输出 `同一次动画 true`。

## 对应的 Android API

`WindowInsetsAnimation.Callback` 的 `onPrepare(animation)`、`onStart(animation, bounds)`、`onEnd(animation)` 的参数 `animation`。`onStart` 的 `bounds` 不在事件上，在这个对象的 `lowerBound`、`upperBound` 上。

## 参见

- [`WindowInsetsAnimation`](../window-insets-animation.md)
- [`WindowInsetsAnimationEvent`](../window-insets-animation-event.md)
- [`windowinsetsanimationstart`](../activity/windowinsetsanimationstart-event.md)
