---
type: reference
native: "android.view.WindowInsetsAnimation.Callback#onEnd"
---

# `Activity`：`windowinsetsanimationend` 事件

**`windowinsetsanimationend`** 事件在窗口边衬的一次动画结束时派发。

动画结束不等于键盘停在了动画的终点：用返回手势收起键盘、划到一半放弃时，照样派发这个事件，键盘接着弹回原来的高。所以收到它之后，读一次 [`activity.windowInsets`](windowinsets.md)，按现在的值摆好界面。

## 语法

```
activity.addEventListener('windowinsetsanimationend', (event) => { })
```

## 事件对象

[`WindowInsetsAnimationEvent`](../window-insets-animation-event.md)，除 `type`、`target` 外带一个只读的字段：

**[`animation`](../window-insets-animation-event/animation.md)**

结束的这一次动画，和这次动画之前几个事件带的是同一个对象。这时它的 [`fraction`](../window-insets-animation/fraction.md) 是 1。

只监听这一个事件时也带着上下界：[`lowerBound`](../window-insets-animation/lowerbound.md)、[`upperBound`](../window-insets-animation/upperbound.md) 有值。

- `target` 是页面。
- 不能取消：`cancelable` 是 `false`。

## 什么时候派发

- 当场派发。
- 在最后一帧 [`windowinsetsanimationprogress`](windowinsetsanimationprogress-event.md) 之后。
- 用返回手势收起键盘、划到一半放弃：照样派发，`fraction` 也是 1。紧接着派发一次 [`windowinsetschange`](windowinsetschange-event.md)，`ime` 回到键盘的高（键盘弹回来时没有动画）。这是在 Pixel 6（Android 17，Gboard）上手动试的。
- 页面销毁之后不再派发。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationend', (ev) => {
    const insets = activity.windowInsets;
    if (insets === null || ev.animation === null) return;
    console.log(ev.animation.fraction, insets.ime.bottom > 0 ? '键盘弹着' : '键盘收起了');
  });
});
```

**结果**：放一个输入框在页面上，点它弹出键盘，动画结束时输出 `1 键盘弹着`；收起键盘，输出 `1 键盘收起了`。

## 对应的 Android API

`WindowInsetsAnimation.Callback.onEnd(WindowInsetsAnimation animation)`。

## 参见

- [`windowinsetsanimationprepare`](windowinsetsanimationprepare-event.md)：一次动画的开头
- [`windowInsets`](windowinsets.md)：动画结束之后的边衬
- [`WindowInsetsAnimation`](../window-insets-animation.md)
