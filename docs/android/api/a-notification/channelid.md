---
type: reference
native: "android.app.Notification.Builder#setChannelId"
---

# `ANotification`：`channelId` 属性

**`channelId`** 只读属性是这条通知发到的渠道的 `id`。通知出不出声、弹不弹出来，由这个渠道的设置决定。

## 值

字符串，不是空串。

- 可读：是。读回构造时写的值。
- 可写：否。给它赋值抛 `TypeError`。
- 构造时必须给。建 `ANotification` 时不检查这个渠道在不在；[`notify()`](../notification-manager/notify.md) 时渠道还没建，抛 `NotFoundError`。
- 通知发出去之后，[`activeNotifications`](../notification-manager/activenotifications.md) 里那一项的 `channelId` 也是它。

### 写错时

构造时没给，抛 `TypeError`：`Failed to construct 'ANotification': options.channelId is required`。给空串：`Failed to construct 'ANotification': options.channelId is empty`。

## 示例

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: '订单', importance: 'high' }));
const n = new ANotification({ channelId: 'orders', contentTitle: '订单已发货' });
console.log(n.channelId, manager.getNotificationChannel(n.channelId) !== null);
```

**结果**：控制台输出 `orders true`。

## 对应的 Android API

`new Notification.Builder(Context, String channelId)` 的第二个参数，或者 `Notification.Builder.setChannelId()`。读是 `Notification.getChannelId()`。

## 参见

- [`NotificationChannel`](../notification-channel.md)
- [`createNotificationChannel()`](../notification-manager/createnotificationchannel.md)
