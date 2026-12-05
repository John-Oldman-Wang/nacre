---
type: reference
native: "androidx.lifecycle.Lifecycle#getCurrentState"
---

# `Activity`: `lifecycleState` property

The read-only **`lifecycleState`** property is the activity's lifecycle state: whether it has been created, whether it is visible, whether it is in the foreground, and whether it has been destroyed.

## Value

A string:

| Value | Meaning |
| --- | --- |
| `'initialized'` | The activity object exists but hasn't been created yet |
| `'created'` | Created but not visible: just created and not yet shown, or after [`stop`](stop-event.md) |
| `'started'` | Visible but not in the foreground: after [`start`](start-event.md) and before [`resume`](resume-event.md), or after [`pause`](pause-event.md) |
| `'resumed'` | In the foreground, receiving user input |
| `'destroyed'` | Already destroyed |

- Read-only. Assigning to it throws `TypeError`.
- Only the system changes it. When it changes, one of `start`, `resume`, `pause`, `stop` is dispatched on the activity; there is no separate change event.
- At the moment [`activitycreate`](../application/activitycreate-event.md) is dispatched it is `'created'`. After `resume` it is `'resumed'`, after `stop` it is `'created'`, and after the activity is destroyed it is `'destroyed'`.
- What you read is the state at the moment you read it. Lifecycle events are dispatched a little after the thing happened, so what you read in a callback may already have moved on: on a Pixel 6 (Android 17), when the activity is closed with back, what you read in the `stop` callback is `'destroyed'`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const list = new TextView();
  list.text = 'Quotes';
  list.paddingTop = 80;
  activity.contentView = list;

  setInterval(() => {
    if (activity.lifecycleState !== 'resumed') return;
    list.text = 'Quotes ' + new Date().toLocaleTimeString();
  }, 1000);
});
```

**Effect**: While the activity is in the foreground, the text refreshes once a second; after switching to another app it stops refreshing, and resumes when you come back.

## Corresponding Android API

`getLifecycle().getCurrentState()` of AndroidX; the constants of `Lifecycle.State` become lowercase strings: `INITIALIZED` is written `'initialized'`, `RESUMED` is written `'resumed'`, and so on.

## See also

- [`start`](start-event.md), [`resume`](resume-event.md), [`pause`](pause-event.md), [`stop`](stop-event.md)
- [Handle activities and their lifecycle](../../guides/activities.md)
