---
type: reference
native: "android.app.Notification.Builder#setChannelId"
---

# `ANotification`: `channelId` property

The **`channelId`** read-only property is the `id` of the channel this notification goes to. Whether the notification makes a sound or pops up is decided by that channel's settings.

## Value

A string, not empty.

- Readable: yes. Reads back the value written in the constructor.
- Writable: no. Assigning to it throws `TypeError`.
- Required in the constructor. Whether the channel exists isn't checked when the `ANotification` is created; if the channel hasn't been created at [`notify()`](../notification-manager/notify.md), it throws `NotFoundError`.
- After the notification is posted, the `channelId` of its entry in [`activeNotifications`](../notification-manager/activenotifications.md) is this value too.

### Invalid values

Not given in the constructor, it throws `TypeError`: `Failed to construct 'ANotification': options.channelId is required`. An empty string: `Failed to construct 'ANotification': options.channelId is empty`.

## Examples

```js
const manager = application.notificationManager;
manager.createNotificationChannel(new NotificationChannel({ id: 'orders', name: 'Orders', importance: 'high' }));
const n = new ANotification({ channelId: 'orders', contentTitle: 'Order shipped' });
console.log(n.channelId, manager.getNotificationChannel(n.channelId) !== null);
```

**Result**: The console prints `orders true`.

## Corresponding Android API

The second argument of `new Notification.Builder(Context, String channelId)`, or `Notification.Builder.setChannelId()`. Reading it is `Notification.getChannelId()`.

## See also

- [`NotificationChannel`](../notification-channel.md)
- [`createNotificationChannel()`](../notification-manager/createnotificationchannel.md)
