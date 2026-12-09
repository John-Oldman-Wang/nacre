---
type: reference
---

# `NotificationEvent`：`data` 属性

**`data`** 只读属性是用户点了或者划掉的那条通知的 [`data`](../a-notification/data.md)：发它时 `ANotification` 上带着的数据。

## 值

字符串、数、布尔、数组、普通对象，或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 运行时派发的：和发通知时 `ANotification` 的 `data` 一样的一份数据；通知没带数据时是 `null`。在 Pixel 6（Android 17）上验证过。每个事件对象有自己的一份，改它不影响别的。同一个事件对象每次读到同一个值。
- 自己用 [`new NotificationEvent()`](constructor.md) 建的，是构造时给的值，原样，不复制；不给是 `null`。

## 示例

```js
application.addEventListener('notificationclick', (e) => {
  const data = /** @type {{ order?: string } | null} */ (e.data);
  if (data !== null && data.order !== undefined) {
    console.log('打开订单', data.order);
  }
});
```

**效果**：用户点了 `data` 是 `{ order: 'A-1024' }` 的通知，控制台输出 `打开订单 A-1024`。

## 对应的 Android API

Java 要自己在 `Notification.Builder` 的 extras 或者点通知的 `Intent` 里放数据，在打开的页面里取出来。这里给 `ANotification` 的 `data`，事件里拿回同样的值。

## 参见

- [`ANotification.data`](../a-notification/data.md)
- [`NotificationEvent`](../notification-event.md)
