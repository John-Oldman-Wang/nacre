---
type: reference
native: "android.view.WindowInsetsAnimation.Callback#onStart"
---

# `Activity`：`windowinsetsanimationstart` 事件

**`windowinsetsanimationstart`** 事件在窗口边衬的一次动画开始时派发。这时动画的上下界有了：比如键盘弹出，下界的底边是 0，上界的底边是键盘的高。

## 语法

```
activity.addEventListener('windowinsetsanimationstart', (event) => { })
```

## 事件对象

[`WindowInsetsAnimationEvent`](../window-insets-animation-event.md)，除 `type`、`target` 外带一个只读的字段：

**[`animation`](../window-insets-animation-event/animation.md)**

开始的这一次动画，和 [`windowinsetsanimationprepare`](windowinsetsanimationprepare-event.md) 带的是同一个对象。

从这时起它的 [`lowerBound`](../window-insets-animation/lowerbound.md)、[`upperBound`](../window-insets-animation/upperbound.md) 有了值，到动画结束不变。[`fraction`](../window-insets-animation/fraction.md)、[`interpolatedFraction`](../window-insets-animation/interpolatedfraction.md) 是 0，[`alpha`](../window-insets-animation/alpha.md) 是 1。

- `target` 是页面。
- 不能取消：`cancelable` 是 `false`。

## 什么时候派发

- 当场派发：系统做这一帧时等监听器执行完再接着做。
- 在 [`windowinsetschange`](windowinsetschange-event.md) 之后、第一帧 [`windowinsetsanimationprogress`](windowinsetsanimationprogress-event.md) 之前。
- 从这时起到动画结束，读 [`activity.windowInsets`](windowinsets.md) 一直是终点的值。每一帧的值要从 `windowinsetsanimationprogress` 的事件里拿。
- 页面销毁之后不再派发。

在 Pixel 6（Android 17，动画时长缩放是 1，Gboard）上：

| | 键盘弹出 | 键盘收起 |
| --- | --- | --- |
| `animation.types` | `['ime']` | `['ime']` |
| `animation.duration` | 285 毫秒 | 285 毫秒 |
| `lowerBound.bottom` | 0 | 0 |
| `upperBound.bottom` | 346.29 dp | 346.29 dp |

收起时上下界和弹出时一样，不是反过来的。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    const animation = ev.animation;
    if (animation === null || animation.lowerBound === null || animation.upperBound === null) return;
    console.log(animation.duration, animation.lowerBound.bottom, animation.upperBound.bottom);
  });
});
```

**结果**：放一个输入框在页面上，点它弹出键盘时，在 Pixel 6 上输出 `285 0` 和约 346.29：时长（毫秒）、下界和上界的底边（dp）。

## 对应的 Android API

`WindowInsetsAnimation.Callback.onStart(WindowInsetsAnimation animation, WindowInsetsAnimation.Bounds bounds)`。`bounds` 的 `getLowerBound()`、`getUpperBound()` 在这里是 `animation.lowerBound`、`animation.upperBound`，单位换成了 dp。Java 要求回调返回上下界，这里没有返回值：系统拿到的还是原来的上下界。

## 参见

- [`windowinsetsanimationprogress`](windowinsetsanimationprogress-event.md)：每一帧
- [`lowerBound`](../window-insets-animation/lowerbound.md)、[`upperBound`](../window-insets-animation/upperbound.md)
- [`WindowInsetsAnimation`](../window-insets-animation.md)
