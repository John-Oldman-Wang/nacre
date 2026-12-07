---
type: reference
native: "androidx.activity.ComponentActivity#addOnMultiWindowModeChangedListener"
---

# `Activity`：`multiwindowmodechange` 事件

**`multiwindowmodechange`** 事件在页面进入或离开多窗口模式时派发，比如用户把 App 拖进分屏、退出分屏。监听器里读 [`activity.isInMultiWindowMode`](isinmultiwindowmode.md) 拿新的状态。

## 语法

```
activity.addEventListener('multiwindowmodechange', (event) => { })
```

## 事件对象

普通的 [`Event`](../event.md)，不带新的状态。`target` 是页面。`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

系统把页面放进或拿出多窗口模式之后派发，回调在事情发生之后稍晚一点执行。

- 页面不重建。页面、它的内容、JS 里的状态都还在。
- 进出分屏时页面的大小也变了，页面另外派发 [`configurationchange`](configurationchange-event.md) 和 [`windowinsetschange`](windowinsetschange-event.md)。按新的大小排版，在那两个事件里做；这个事件只说明模式变了。
- 页面销毁之后不再派发。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('multiwindowmodechange', () => {
    console.log('分屏', activity.isInMultiWindowMode);
  });
});
```

**效果**：用户把 App 拖进分屏，输出 `分屏 true`；退出分屏，输出 `分屏 false`。

## 对应的 Android API

页面的 `onMultiWindowModeChanged(isInMultiWindowMode, newConfig)`，AndroidX 的 `addOnMultiWindowModeChangedListener`。Java 的回调带着新的状态和配置；这里不带，在回调里读 `activity.isInMultiWindowMode` 和 `activity.configuration`。

## 参见

- [`isInMultiWindowMode`](isinmultiwindowmode.md)
- [`configurationchange`](configurationchange-event.md)：页面的大小变了
- [避开系统栏和刘海](../../guides/window-insets.md#分屏时)
