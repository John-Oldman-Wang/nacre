---
type: reference
native: "android.app.NotificationChannel#getId"
---

# `NotificationChannel`: `id` property

The **`id`** read-only property is the channel's `id`: the app uses it to refer to this channel, and it is what the [`channelId`](../a-notification/channelid.md) of an [`ANotification`](../a-notification.md) holds. The user doesn't see it.

## Value

A string, not empty.

- Readable: yes. Reads back the value written in the constructor.
- Writable: no. Assigning to it throws `TypeError`.
- Unique within the app: calling [`createNotificationChannel()`](../notification-manager/createnotificationchannel.md) again with the same `id` changes the existing channel instead of creating a new one.
- A channel's `id` can't change once it is created. For a channel with a different set of settings, use a new `id`; see [`deleteNotificationChannel()`](../notification-manager/deletenotificationchannel.md).

## Examples

```js
const channel = new NotificationChannel({ id: 'orders', name: 'Orders', importance: 'high' });
console.log(channel.id);
```

**Result**: The console prints `orders`.

## Corresponding Android API

`NotificationChannel.getId()`, given in Java's constructor.

## See also

- [`NotificationChannel()`](constructor.md)
- [`ANotification.channelId`](../a-notification/channelid.md)
