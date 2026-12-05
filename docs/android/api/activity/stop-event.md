---
type: reference
native: "android.app.Activity#onStop"
---

# `Activity`：`stop` 事件

**`stop`** 事件在页面变得看不见时派发。

## 语法

```
activity.addEventListener('stop', (event) => { })
```

## 事件对象

普通的 [`Event`](../../../api/event.md)，不带别的字段。`target` 是页面。`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

页面从看得见变成看不见时派发，回调在事情发生之后稍晚一点执行。之前是 [`pause`](pause-event.md)。

| 情况 | 依次派发 |
| --- | --- |
| 用户切到别的 App，或者 App 打开了别的 App（比如 [`openURL()`](../application/openurl.md) 打开浏览器） | `pause`、`stop` |
| 页面被关掉 | `pause`、`stop`，`application` 上的 [`activitydestroy`](../application/activitydestroy-event.md) 在 `stop` 之前 |

- 切到别的 App 时，派发之后 [`lifecycleState`](lifecyclestate.md) 是 `'created'`。
- 页面被关掉时，`stop` 在 `activitydestroy` 之后才派发，回调里 `lifecycleState` 已经是 `'destroyed'`，[`contentView`](contentview.md) 是 `null`。要在页面销毁前做的事，写在 `activitydestroy` 里。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('stop', () => {
    console.log(activity.lifecycleState === 'destroyed' ? '页面关了' : '页面到后台了');
  });
});
```

**效果**：切到别的 App 时输出 `页面到后台了`；页面被关掉时输出 `页面关了`。

## 对应的 Android API

`Activity.onStop()`，AndroidX 的 `Lifecycle.Event.ON_STOP`。

## 参见

- [`start`](start-event.md)：反过来，页面看得见了
- [`activitydestroy`](../application/activitydestroy-event.md)
- [`lifecycleState`](lifecyclestate.md)
- [处理页面和它的生命周期](../../guides/activities.md)
