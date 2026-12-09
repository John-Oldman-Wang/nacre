---
type: reference
native: "android.content.Context#getSystemService"
---

# `Application`：`notificationManager` 属性

**`notificationManager`** 只读属性是 App 的 [`NotificationManager`](../notification-manager.md)：建通知渠道、发通知、取消通知、查看现在显示着的通知。

## 值

一个 `NotificationManager`。

- 可读：是。每次读到的是同一个对象，`application.notificationManager === application.notificationManager` 是 `true`。
- 可写：否。
- 在 `main.js` 的最外层就能读，不用等页面。

## 示例

```js
const manager = application.notificationManager;
console.log(manager instanceof NotificationManager, manager === application.notificationManager);
```

**结果**：控制台输出 `true true`。

## 对应的 Android API

`Context.getSystemService(NotificationManager.class)`。

## 参见

- [`NotificationManager`](../notification-manager.md)
- [发通知](../../guides/notifications.md)
