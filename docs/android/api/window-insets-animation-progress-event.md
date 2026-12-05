---
type: reference
native: android.view.WindowInsetsAnimation.Callback
status: partial
---

# `WindowInsetsAnimationProgressEvent`

**`WindowInsetsAnimationProgressEvent`** 表示窗口边衬动画进行中的一帧。它带着这一帧的边衬 [`windowInsets`](window-insets-animation-progress-event/windowinsets.md)，和这一帧正在进行的动画 [`animations`](window-insets-animation-progress-event/animations.md)。

它是页面上 [`windowinsetsanimationprogress`](activity/windowinsetsanimationprogress-event.md) 事件的事件对象。动画开始、结束的事件是另一个类 [`WindowInsetsAnimationEvent`](window-insets-animation-event.md)。

**继承关系**：[`Event`](../../api/event.md) → `WindowInsetsAnimationProgressEvent`

## 构造函数

[`WindowInsetsAnimationProgressEvent()`](window-insets-animation-progress-event/constructor.md)

自己建一个事件对象，用 `dispatchEvent()` 派发，在测试里模拟一帧。运行时派发的事件总是带着 `windowInsets`；自己建的不给时它是 `null`。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| [`windowInsets`](window-insets-animation-progress-event/windowinsets.md) <small>只读</small> | 这一帧的边衬，一个 [`WindowInsets`](window-insets.md) |
| [`animations`](window-insets-animation-progress-event/animations.md) <small>只读</small> | 这一帧正在进行的动画，冻结的数组 |

属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`Activity`](activity.md) | [`windowinsetsanimationprogress`](activity/windowinsetsanimationprogress-event.md) |

运行时派发的这个事件不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。`target` 是页面。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    if (ev.windowInsets === null) return;
    console.log(ev.windowInsets.ime.bottom, ev.animations.length);
  });
});
```

**结果**：放一个输入框在页面上，点它弹出键盘时，每一帧输出一行：键盘这一帧占的高（dp）和正在进行的动画个数。在 Pixel 6（Android 17，Gboard）上弹出一次输出 26 行，第一个数从 0 一帧一帧增大到约 346.3。

## 对应的 Android API

`WindowInsetsAnimation.Callback.onProgress(insets, runningAnimations)`。Java 的两个参数在这里是事件对象的属性 `windowInsets` 和 `animations`。Java 要求这个回调返回边衬，这里没有返回值：系统收到的还是原来的边衬。

## 参见

- [`windowinsetsanimationprogress`](activity/windowinsetsanimationprogress-event.md)
- [`WindowInsetsAnimation`](window-insets-animation.md)
- [`WindowInsets`](window-insets.md)
- [跟着键盘移动界面](../guides/keyboard.md)
