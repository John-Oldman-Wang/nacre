---
type: reference
native: "android.app.NotificationManager#getNotificationChannels"
---

# `NotificationManager`：`notificationChannels` 属性

**`notificationChannels`** 只读属性是本 App 现在有的全部通知渠道，每个是系统里现在的设置。

## 值

一个冻结的数组，每项是一个 [`NotificationChannel`](../notification-channel.md)。

- 可读：是。每次读都向系统问一次，得到一个新的数组。
- 可写：否。给它赋值抛 `TypeError`；数组是冻结的，不能往里加东西。
- 里面是 App 用 [`createNotificationChannel()`](createnotificationchannel.md) 建过、还没删掉的渠道。一个都没有时是空数组。
- 每一项和 [`getNotificationChannel()`](getnotificationchannel.md) 读到的一样：是系统里现在的值，包括用户改过的。

## 示例

### 列出全部渠道

```js
const manager = application.notificationManager;
for (const channel of manager.notificationChannels) {
  console.log(channel.id, channel.name, channel.importance);
}
```

**结果**：每个渠道输出一行，比如 `orders 订单 high`。

## 对应的 Android API

`NotificationManager.getNotificationChannels()`。

## 参见

- [`getNotificationChannel()`](getnotificationchannel.md)：读一个渠道
- [`createNotificationChannel()`](createnotificationchannel.md)
- [`deleteNotificationChannel()`](deletenotificationchannel.md)
