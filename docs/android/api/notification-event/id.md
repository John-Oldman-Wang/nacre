---
type: reference
---

# `NotificationEvent`：`id` 属性

**`id`** 只读属性是用户点了或者划掉的那条通知的 `id`：发它时传给 [`notify()`](../notification-manager/notify.md) 的第一个参数。

## 值

一个 32 位整数。

- 只读。给它赋值抛 `TypeError`。
- 和 [`tag`](tag.md) 一起认出是哪一条通知。要取消这条通知，用 `cancel(e.id, { tag: e.tag })`。
- 自己用 [`new NotificationEvent()`](constructor.md) 建的，是构造时给的值。

## 示例

```js
application.addEventListener('notificationclick', (e) => {
  console.log('点了第', e.id, '号通知');
});
```

**效果**：用户点了用 `notify(1024, …)` 发的通知，控制台输出 `点了第 1024 号通知`。

## 对应的 Android API

Java 的 `NotificationManager.notify(id, notification)` 的 `id`。Java 要自己把它放进点通知的 `Intent` 里再取出来，这里事件对象上直接有。

## 参见

- [`tag`](tag.md)
- [`NotificationEvent`](../notification-event.md)
