---
type: reference
native: "android.view.WindowInsetsAnimation.Callback#onProgress"
---

# `Activity`：`windowinsetsanimationprogress` 事件

**`windowinsetsanimationprogress`** 事件在窗口边衬的动画进行中每一帧派发一次，带着这一帧的边衬。让输入栏这类界面跟着键盘一帧一帧移动，就在这个事件里按它带的边衬挪。

## 语法

```
activity.addEventListener('windowinsetsanimationprogress', (event) => { })
```

## 事件对象

[`WindowInsetsAnimationProgressEvent`](../window-insets-animation-progress-event.md)，除 `type`、`target` 外带两个只读的字段：

**[`windowInsets`](../window-insets-animation-progress-event/windowinsets.md)**

这一帧的边衬，一个 [`WindowInsets`](../window-insets.md)，单位是 [dp](../units.md)。

**[`animations`](../window-insets-animation-progress-event/animations.md)**

这一帧正在进行的动画，冻结的数组。元素和 `windowinsetsanimationprepare`、`windowinsetsanimationstart` 带的是同一个对象，`fraction`、`interpolatedFraction`、`alpha` 已经更新成这一帧的值。

- `target` 是页面。
- 不能取消：`cancelable` 是 `false`。

## 什么时候派发

- 当场派发：系统画这一帧之前等监听器执行完。监听器里改的视图属性，和键盘的这一帧画在同一帧上。在 Pixel 6 上录屏量过：按这一帧的 `ime` 挪输入栏，每一帧输入栏的下沿和键盘的上沿差 1 像素以内。
- 在 [`windowinsetsanimationstart`](windowinsetsanimationstart-event.md) 之后、[`windowinsetsanimationend`](windowinsetsanimationend-event.md) 之前，每一帧一次。
- 动画进行中读 [`activity.windowInsets`](windowinsets.md) 是终点的值，不是这一帧的。
- 页面销毁之后不再派发。在销毁的页面上加监听器不抛异常。

在 Pixel 6（Android 17，动画时长缩放是 1，Gboard）上：

- 键盘弹出派发 26 次，收起派发 28 次，相邻两次隔 11 到 18 毫秒。
- 弹出时 `ime.bottom` 依次是 0、0、14.9、80.4……一直增大到 346.3；收起时前两帧还是 346.3，之后减小到 0。
- 用返回手势收起键盘时，动画跟着手指走，派发 56 到 84 次。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @type {number[]} */
  let frames = [];
  activity.addEventListener('windowinsetsanimationstart', () => {
    frames = [];
  });
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    if (ev.windowInsets !== null) frames.push(Math.round(ev.windowInsets.ime.bottom));
  });
  activity.addEventListener('windowinsetsanimationend', () => {
    console.log(frames.length, frames.join(' '));
  });
});
```

**结果**：放一个输入框在页面上，点它弹出键盘，动画结束时输出一行：先是帧数，后面是每一帧键盘的高（dp，取整）。在 Pixel 6 上第一个数是 26，后面从 0 增大到 346。

## 对应的 Android API

`WindowInsetsAnimation.Callback.onProgress(WindowInsets insets, List<WindowInsetsAnimation> runningAnimations)`。两个参数在这里是事件对象的 `windowInsets`、`animations`，边衬的单位换成了 dp。Java 要求回调返回边衬，这里没有返回值：系统拿到的还是原来的边衬，往子视图照常传。

## 参见

- [`WindowInsetsAnimationProgressEvent`](../window-insets-animation-progress-event.md)
- [`WindowInsetsAnimation`](../window-insets-animation.md#输入栏跟着键盘移动)：输入栏跟着键盘移动的完整示例
- [跟着键盘移动界面](../../guides/keyboard.md)
