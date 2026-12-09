---
type: reference
native: "android.app.NotificationManager#getNotificationChannels"
---

# `NotificationManager`: `notificationChannels` property

The **`notificationChannels`** read-only property is all of this app's notification channels, each with its current settings in the system.

## Value

A frozen array; each item is a [`NotificationChannel`](../notification-channel.md).

- Readable: yes. Every read asks the system and gives a new array.
- Writable: no. Assigning to it throws `TypeError`; the array is frozen, and nothing can be added to it.
- It holds the channels the app created with [`createNotificationChannel()`](createnotificationchannel.md) and hasn't deleted. When there are none, it is an empty array.
- Each item is the same as what [`getNotificationChannel()`](getnotificationchannel.md) reads: the current values in the system, including the user's changes.

## Examples

### List all channels

```js
const manager = application.notificationManager;
for (const channel of manager.notificationChannels) {
  console.log(channel.id, channel.name, channel.importance);
}
```

**Result**: One line per channel, for example `orders Orders high`.

## Corresponding Android API

`NotificationManager.getNotificationChannels()`.

## See also

- [`getNotificationChannel()`](getnotificationchannel.md): read one channel
- [`createNotificationChannel()`](createnotificationchannel.md)
- [`deleteNotificationChannel()`](deletenotificationchannel.md)
