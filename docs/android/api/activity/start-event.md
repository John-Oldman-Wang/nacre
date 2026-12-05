---
type: reference
native: "android.app.Activity#onStart"
---

# `Activity`：`start` 事件

**`start`** 事件在页面变得看得见时派发。

## 语法

```
activity.addEventListener('start', (event) => { })
```

## 事件对象

普通的 [`Event`](../../../api/event.md)，不带别的字段。`target` 是页面。`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

页面从看不见变成看得见时派发，回调在事情发生之后稍晚一点执行。之后一般紧跟着 [`resume`](resume-event.md)。

| 情况 | 依次派发 |
| --- | --- |
| 页面刚建好，第一次显示 | `start`、`resume` |
| 用户从别的 App、桌面回到这个 App | `start`、`resume` |

- 要收到页面第一次的 `start`，在 [`activitycreate`](../application/activitycreate-event.md) 的回调里订。订之前已经发生的不会补发。
- 回调里读 [`lifecycleState`](lifecyclestate.md) 读到的是读那一刻的状态，可能已经走到后面去了。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('start', () => console.log('看得见了'));
  activity.addEventListener('stop', () => console.log('看不见了'));
});
```

**效果**：页面第一次显示时输出 `看得见了`。切到别的 App 时输出 `看不见了`，切回来又输出 `看得见了`。

## 对应的 Android API

`Activity.onStart()`，AndroidX 的 `Lifecycle.Event.ON_START`。JS 不写页面的子类，在页面上监听这个事件。

## 参见

- [`stop`](stop-event.md)：反过来，页面看不见了
- [`resume`](resume-event.md)
- [`lifecycleState`](lifecyclestate.md)
- [处理页面和它的生命周期](../../guides/activities.md)
