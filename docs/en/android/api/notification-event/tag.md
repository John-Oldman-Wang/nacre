---
type: reference
---

# `NotificationEvent`: `tag` property

The **`tag`** read-only property is the `tag` of the notification the user tapped or swiped away: the `options.tag` passed to [`notify()`](../notification-manager/notify.md) when it was sent.

## Value

A string, or `null`.

- Read-only. Assigning to it throws `TypeError`.
- `null` when no `tag` was given when the notification was sent.
- Together with [`id`](id.md), it identifies which notification it is.
- For one you created with [`new NotificationEvent()`](constructor.md), it is the value given to the constructor; `null` if omitted.

## Examples

```js
const manager = application.notificationManager;
application.addEventListener('notificationclick', (e) => {
  console.log(e.tag);
  manager.cancel(e.id, { tag: e.tag });
});
```

**Effect**: The user taps the notification sent with `notify(1, n, { tag: 'order' })`; the console prints `order`, and the notification is canceled.

## Corresponding Android API

The `tag` of Java's `NotificationManager.notify(tag, id, notification)`.

## See also

- [`id`](id.md)
- [`cancel()`](../notification-manager/cancel.md)
