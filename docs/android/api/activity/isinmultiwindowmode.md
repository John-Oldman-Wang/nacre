---
type: reference
native: "android.app.Activity#isInMultiWindowMode"
---

# `Activity`：`isInMultiWindowMode` 属性

**`isInMultiWindowMode`** 只读属性表示页面是不是在多窗口模式里。最常见的多窗口模式是分屏：两个 App 上下（或左右）各占屏幕的一部分。

## 值

布尔值。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- `true`：页面在分屏这类多窗口模式里，只占屏幕的一部分。
- `false`：页面全屏显示。
- 由系统改。变了时页面派发 [`multiwindowmodechange`](multiwindowmodechange-event.md)。
- 进出分屏时页面的大小也变了：页面另外派发 [`configurationchange`](configurationchange-event.md)（[`configuration`](configuration.md) 的 `screenWidth`、`screenHeight` 变了）和 [`windowinsetschange`](windowinsetschange-event.md)。
- 页面销毁之后读出销毁那一刻的值。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  console.log(activity.isInMultiWindowMode);
  activity.addEventListener('multiwindowmodechange', () => {
    console.log(activity.isInMultiWindowMode ? '分屏了' : '回到全屏');
  });
});
```

**效果**

- App 全屏打开时，控制台输出 `false`。
- 用户把 App 拖进分屏，输出 `分屏了`；退出分屏，输出 `回到全屏`。

## 对应的 Android API

`Activity.isInMultiWindowMode()`，改成了只读属性。

## 参见

- [`multiwindowmodechange`](multiwindowmodechange-event.md)：进出多窗口模式时派发
- [避开系统栏和刘海](../../guides/window-insets.md#分屏时)：分屏时窗口边衬怎么变
