---
type: reference
native: "android.app.NotificationChannel#getId"
---

# `NotificationChannel`：`id` 属性

**`id`** 只读属性是渠道的 `id`：App 用它认这个渠道，[`ANotification`](../a-notification.md) 的 [`channelId`](../a-notification/channelid.md) 写的就是它。用户看不到它。

## 值

字符串，不是空串。

- 可读：是。读回构造时写的值。
- 可写：否。给它赋值抛 `TypeError`。
- 在本 App 里唯一：同一个 `id` 再 [`createNotificationChannel()`](../notification-manager/createnotificationchannel.md) 一次，是改原来那个渠道，不是新建一个。
- 渠道建好之后 `id` 不能改。要换一套设置的渠道，用一个新的 `id`，见 [`deleteNotificationChannel()`](../notification-manager/deletenotificationchannel.md)。

## 示例

```js
const channel = new NotificationChannel({ id: 'orders', name: '订单', importance: 'high' });
console.log(channel.id);
```

**结果**：控制台输出 `orders`。

## 对应的 Android API

`NotificationChannel.getId()`，在 Java 的构造函数里给。

## 参见

- [`NotificationChannel()`](constructor.md)
- [`ANotification.channelId`](../a-notification/channelid.md)
