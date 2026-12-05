---
type: reference
native: "androidx.lifecycle.Lifecycle#getCurrentState"
---

# `Activity`：`lifecycleState` 属性

**`lifecycleState`** 只读属性是页面的生命周期状态：建好了没有、看不看得见、在不在前台、销毁了没有。

## 值

字符串：

| 值 | 含义 |
| --- | --- |
| `'initialized'` | 页面对象有了，还没建好 |
| `'created'` | 建好了但看不见：刚建好还没显示，或者 [`stop`](stop-event.md) 之后 |
| `'started'` | 看得见，但不在前台：[`start`](start-event.md) 之后、[`resume`](resume-event.md) 之前，或者 [`pause`](pause-event.md) 之后 |
| `'resumed'` | 在前台，接收用户的操作 |
| `'destroyed'` | 已经销毁 |

- 只读。给它赋值抛 `TypeError`。
- 只有系统改它。它变了，页面上派发 `start`、`resume`、`pause`、`stop` 之一，没有单独的变化事件。
- [`activitycreate`](../application/activitycreate-event.md) 派发的那一刻是 `'created'`。`resume` 之后是 `'resumed'`，`stop` 之后是 `'created'`，页面销毁之后是 `'destroyed'`。
- 读的是读那一刻的状态。生命周期事件在事情发生之后稍晚一点派发，回调里读到的可能已经走到后面去了：在 Pixel 6（Android 17）上，按返回关掉页面时，`stop` 的回调里读到的是 `'destroyed'`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const list = new TextView();
  list.text = '行情';
  list.paddingTop = 80;
  activity.contentView = list;

  setInterval(() => {
    if (activity.lifecycleState !== 'resumed') return;
    list.text = '行情 ' + new Date().toLocaleTimeString();
  }, 1000);
});
```

**效果**：页面在前台时，文字每秒刷新一次；切到别的 App 后不再刷新，回来接着刷新。

## 对应的 Android API

AndroidX 的 `getLifecycle().getCurrentState()`，`Lifecycle.State` 的常量改成小写的字符串：`INITIALIZED` 写成 `'initialized'`，`RESUMED` 写成 `'resumed'`，其余同理。

## 参见

- [`start`](start-event.md)、[`resume`](resume-event.md)、[`pause`](pause-event.md)、[`stop`](stop-event.md)
- [处理页面和它的生命周期](../../guides/activities.md)
