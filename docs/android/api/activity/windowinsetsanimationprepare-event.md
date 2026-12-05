---
type: reference
native: "android.view.WindowInsetsAnimation.Callback#onPrepare"
---

# `Activity`：`windowinsetsanimationprepare` 事件

**`windowinsetsanimationprepare`** 事件在窗口边衬的一次动画要开始时派发，比如软键盘要弹出或收起。这时系统还没把动画终点的边衬分发出来。

收到它就知道：这一次的边衬由动画带着一帧一帧走，接下来的 [`windowinsetschange`](windowinsetschange-event.md) 带的是终点的值，先不要照它挪。

## 语法

```
activity.addEventListener('windowinsetsanimationprepare', (event) => { })
```

## 事件对象

[`WindowInsetsAnimationEvent`](../window-insets-animation-event.md)，除 `type`、`target` 外带一个只读的字段：

**[`animation`](../window-insets-animation-event/animation.md)**

要开始的这一次动画，一个 [`WindowInsetsAnimation`](../window-insets-animation.md)。之后的 `windowinsetsanimationstart`、每一帧的 `windowinsetsanimationprogress`、`windowinsetsanimationend` 带的是同一个对象。

这时它的 [`lowerBound`](../window-insets-animation/lowerbound.md)、[`upperBound`](../window-insets-animation/upperbound.md) 是 `null`；[`fraction`](../window-insets-animation/fraction.md)、[`interpolatedFraction`](../window-insets-animation/interpolatedfraction.md) 是 0，[`alpha`](../window-insets-animation/alpha.md) 是 1。

- `target` 是页面。
- 不能取消：`cancelable` 是 `false`。

## 什么时候派发

- 当场派发：系统做这一帧时等监听器执行完再接着做。
- 一次动画的顺序是：`windowinsetsanimationprepare`、[`windowinsetschange`](windowinsetschange-event.md)（已经是终点的值）、[`windowinsetsanimationstart`](windowinsetsanimationstart-event.md)、每一帧一次 [`windowinsetsanimationprogress`](windowinsetsanimationprogress-event.md)、[`windowinsetsanimationend`](windowinsetsanimationend-event.md)。在 Pixel 6（Android 17，Gboard）上键盘弹出、收起都是这个顺序。
- 这时读 [`activity.windowInsets`](windowinsets.md) 还是起点的值：键盘弹出时 `ime` 是 0。
- 系统不放动画的变化不派发，比如切到表情面板、换回字母键盘。
- 页面销毁之后不再派发。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  let animating = false;
  activity.addEventListener('windowinsetsanimationprepare', () => {
    animating = true;
    const insets = activity.windowInsets;
    console.log('prepare', insets === null ? null : insets.ime.bottom);
  });
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    console.log('change', animating, insets === null ? null : insets.ime.bottom);
  });
  activity.addEventListener('windowinsetsanimationend', () => {
    animating = false;
  });
});
```

**结果**：放一个输入框在页面上，点它弹出键盘时，在 Pixel 6 上先输出 `prepare 0`，接着输出 `change true` 和约 346.29：`windowinsetschange` 来时已经是键盘弹出之后的值，而 `animating` 告诉监听器这一次由动画管。

## 对应的 Android API

`WindowInsetsAnimation.Callback.onPrepare(WindowInsetsAnimation animation)`。运行时在页面最外层的视图上装回调，分发模式是接着往子视图传。Java 的回调装在视图上，这里只在页面上派发。

## 参见

- [`windowinsetsanimationstart`](windowinsetsanimationstart-event.md)：动画开始了
- [`WindowInsetsAnimation`](../window-insets-animation.md#一次动画的事件顺序)：一次动画的事件顺序
- [跟着键盘移动界面](../../guides/keyboard.md)
