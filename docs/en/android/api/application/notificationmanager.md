---
type: reference
native: "android.content.Context#getSystemService"
---

# `Application`: `notificationManager` property

The **`notificationManager`** read-only property is the app's [`NotificationManager`](../notification-manager.md): it creates notification channels, posts notifications, cancels them, and lists the notifications showing now.

## Value

A `NotificationManager`.

- Readable: yes. Every read returns the same object; `application.notificationManager === application.notificationManager` is `true`.
- Writable: no.
- It can be read at the top level of `main.js`, with no need to wait for an activity.

## Examples

```js
const manager = application.notificationManager;
console.log(manager instanceof NotificationManager, manager === application.notificationManager);
```

**Result**: The console prints `true true`.

## Corresponding Android API

`Context.getSystemService(NotificationManager.class)`.

## See also

- [`NotificationManager`](../notification-manager.md)
- [Posting notifications](../../guides/notifications.md)
