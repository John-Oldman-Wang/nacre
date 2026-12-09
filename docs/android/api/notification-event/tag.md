---
type: reference
---

# `NotificationEvent`：`tag` 属性

**`tag`** 只读属性是用户点了或者划掉的那条通知的 `tag`：发它时传给 [`notify()`](../notification-manager/notify.md) 的 `options.tag`。

## 值

字符串，或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 发通知时没给 `tag` 的，是 `null`。
- 和 [`id`](id.md) 一起认出是哪一条通知。
- 自己用 [`new NotificationEvent()`](constructor.md) 建的，是构造时给的值，不给是 `null`。

## 示例

```js
const manager = application.notificationManager;
application.addEventListener('notificationclick', (e) => {
  console.log(e.tag);
  manager.cancel(e.id, { tag: e.tag });
});
```

**效果**：用户点了用 `notify(1, n, { tag: 'order' })` 发的通知，控制台输出 `order`，这条通知被取消。

## 对应的 Android API

Java 的 `NotificationManager.notify(tag, id, notification)` 的 `tag`。

## 参见

- [`id`](id.md)
- [`cancel()`](../notification-manager/cancel.md)
