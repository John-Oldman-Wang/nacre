---
type: reference
native: android.view.WindowInsetsAnimation.Callback
status: partial
---

# `WindowInsetsAnimationEvent`

**`WindowInsetsAnimationEvent`** 表示一次窗口边衬动画的开头或结尾：动画要开始了、开始了、结束了。它带着那一次动画 [`animation`](window-insets-animation-event/animation.md)。

它是页面上三个事件的事件对象。动画进行中每一帧的事件是另一个类 [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md)。

**继承关系**：[`Event`](../../api/event.md) → `WindowInsetsAnimationEvent`

## 构造函数

[`WindowInsetsAnimationEvent()`](window-insets-animation-event/constructor.md)

自己建一个事件对象，用 `dispatchEvent()` 派发，在测试里模拟。运行时派发的事件总是带着 `animation`；自己建的不给 `animation` 时它是 `null`。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| [`animation`](window-insets-animation-event/animation.md) <small>只读</small> | 这一次动画，一个 [`WindowInsetsAnimation`](window-insets-animation.md) |

属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它，要直接读。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`Activity`](activity.md) | [`windowinsetsanimationprepare`](activity/windowinsetsanimationprepare-event.md)、[`windowinsetsanimationstart`](activity/windowinsetsanimationstart-event.md)、[`windowinsetsanimationend`](activity/windowinsetsanimationend-event.md) |

运行时派发的这三个事件不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。`target` 是页面。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    const animation = ev.animation;
    if (animation === null) return;
    console.log(animation.types.join(','), animation.duration, animation.upperBound?.bottom);
  });
});
```

**结果**：放一个输入框在页面上，点它弹出键盘时，在 Pixel 6（Android 17，Gboard）上输出的依次是 `ime`、`285` 和约 346.29：动画的类型、时长（毫秒）、键盘的高（dp）。

## 对应的 Android API

`WindowInsetsAnimation.Callback` 的 `onPrepare(animation)`、`onStart(animation, bounds)`、`onEnd(animation)`。Java 里 `animation` 是回调的参数，这里是事件对象的属性；`onStart` 的 `bounds` 在 `animation.lowerBound`、`animation.upperBound` 上。

## 参见

- [`WindowInsetsAnimation`](window-insets-animation.md)：事件带着的动画
- [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md)：每一帧的事件
- [跟着键盘移动界面](../guides/keyboard.md)
