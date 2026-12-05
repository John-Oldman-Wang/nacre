---
type: reference
native: "android.app.Activity#onResume"
---

# `Activity`：`resume` 事件

**`resume`** 事件在页面到了前台、开始接收用户的操作时派发。

## 语法

```
activity.addEventListener('resume', (event) => { })
```

## 事件对象

普通的 [`Event`](../../../api/event.md)，不带别的字段。`target` 是页面。`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

页面到了前台时派发，回调在事情发生之后稍晚一点执行。

| 情况 | 依次派发 |
| --- | --- |
| 页面刚建好，第一次显示 | `start`、`resume` |
| 用户从别的 App、桌面回到这个 App | `start`、`resume` |
| App 在前台时被一条链接打开 | `pause`、`resume`，`application` 上的 [`openurl`](../application/openurl-event.md) 在两者之间 |

- 要收到页面第一次的 `resume`，在 [`activitycreate`](../application/activitycreate-event.md) 的回调里订。订之前已经发生的不会补发。
- 派发之后 [`lifecycleState`](lifecyclestate.md) 是 `'resumed'`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @type {ReturnType<typeof setInterval> | null} */
  let timer = null;

  activity.addEventListener('resume', () => {
    timer = setInterval(() => console.log('刷新'), 5000);
  });
  activity.addEventListener('pause', () => {
    if (timer !== null) clearInterval(timer);
    timer = null;
  });
});
```

**效果**：页面在前台时每 5 秒输出一次 `刷新`；离开前台就停下，回到前台再开始。

## 对应的 Android API

`Activity.onResume()`，AndroidX 的 `Lifecycle.Event.ON_RESUME`。

## 参见

- [`pause`](pause-event.md)：反过来，页面离开前台
- [`start`](start-event.md)
- [`lifecycleState`](lifecyclestate.md)
- [处理页面和它的生命周期](../../guides/activities.md)
