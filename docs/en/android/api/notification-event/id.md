---
type: reference
---

# `NotificationEvent`: `id` property

The **`id`** read-only property is the `id` of the notification the user tapped or swiped away: the first argument passed to [`notify()`](../notification-manager/notify.md) when it was sent.

## Value

A 32-bit integer.

- Read-only. Assigning to it throws `TypeError`.
- Together with [`tag`](tag.md), it identifies which notification it is. To cancel this notification, use `cancel(e.id, { tag: e.tag })`.
- For one you created with [`new NotificationEvent()`](constructor.md), it is the value given to the constructor.

## Examples

```js
application.addEventListener('notificationclick', (e) => {
  console.log('Tapped notification number', e.id);
});
```

**Effect**: The user taps the notification sent with `notify(1024, …)`, and the console prints `Tapped notification number 1024`.

## Corresponding Android API

The `id` of Java's `NotificationManager.notify(id, notification)`. In Java you put it into the tap's `Intent` yourself and take it out again; here it is right on the event object.

## See also

- [`tag`](tag.md)
- [`NotificationEvent`](../notification-event.md)
