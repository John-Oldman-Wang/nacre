---
type: reference
---

# `NotificationEvent`: `data` property

The **`data`** read-only property is the [`data`](../a-notification/data.md) of the notification the user tapped or swiped away: the data the `ANotification` carried when it was sent.

## Value

A string, number, boolean, array, plain object, or `null`.

- Read-only. Assigning to it throws `TypeError`.
- Dispatched by the runtime: a copy of the same data as the `data` of the `ANotification` when it was sent; `null` when the notification carried no data. Verified on a Pixel 6 (Android 17). Each event object has its own copy, and changing it doesn't affect the others. Every read on the same event object gives the same value.
- For one you created with [`new NotificationEvent()`](constructor.md), it is the value given to the constructor, as is, not copied; `null` if omitted.

## Examples

```js
application.addEventListener('notificationclick', (e) => {
  const data = /** @type {{ order?: string } | null} */ (e.data);
  if (data !== null && data.order !== undefined) {
    console.log('Open order', data.order);
  }
});
```

**Effect**: The user taps a notification whose `data` is `{ order: 'A-1024' }`, and the console prints `Open order A-1024`.

## Corresponding Android API

In Java you put the data yourself in the extras of `Notification.Builder` or in the tap's `Intent`, and take it out in the activity that was opened. Here you give the `ANotification` its `data`, and get the same value back in the event.

## See also

- [`ANotification.data`](../a-notification/data.md)
- [`NotificationEvent`](../notification-event.md)
