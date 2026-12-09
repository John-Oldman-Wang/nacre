---
type: reference
native: "android.app.NotificationManager#getActiveNotifications"
---

# `NotificationManager`: `activeNotifications` property

The **`activeNotifications`** read-only property is this app's notifications that are showing in the notification shade now.

## Value

A frozen array; each item is a frozen object with these members:

| Member | Type | Meaning |
| --- | --- | --- |
| `id` | number | The `id` given to [`notify()`](notify.md) when posting |
| `tag` | string or `null` | The `tag` given when posting; `null` if none was given |
| `channelId` | string | The channel it belongs to |
| `postTime` | number | When it was posted, in milliseconds since January 1, 1970 (UTC); the same clock as `Date.now()` |
| `data` | any | This notification's [`data`](../a-notification/data.md); `null` if none was given |

- Readable: yes. Every read asks the system and gives a new array.
- Writable: no. Assigning to it throws `TypeError`; the array and every item are frozen.
- Only this app's notifications, and only the ones still showing: those the user swiped away and those canceled with [`cancel()`](cancel.md) aren't in it.
- The system shows and removes notifications a little later: right after `notify()`, the new one isn't necessarily in it yet; right after `cancel()`, the canceled one may still be there. Reading again after a moment gives the right result. Verified on a Pixel 6 (Android 17).
- Notifications posted while the user doesn't let this app show notifications aren't in it.
- `data` is a new copy on every read.

## Examples

### Check whether an order's notification is still there

```js
const manager = application.notificationManager;
const shown = manager.activeNotifications.some((n) => n.tag === 'order' && n.id === 1024);
console.log(shown ? 'Still in the notification shade' : 'Gone');
```

**Result**: While the notification with `id` `1024` and `tag` `'order'` is still showing, it prints `Still in the notification shade`; otherwise it prints `Gone`.

## Corresponding Android API

`NotificationManager.getActiveNotifications()`. Java returns an array of `StatusBarNotification`; here each item has only the five members above: `id` is `getId()`, `tag` is `getTag()`, `channelId` is `getNotification().getChannelId()`, and `postTime` is `getPostTime()`.

## See also

- [`notify()`](notify.md)
- [`cancel()`](cancel.md)
