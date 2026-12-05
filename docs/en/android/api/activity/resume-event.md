---
type: reference
native: "android.app.Activity#onResume"
---

# `Activity`: `resume` event

The **`resume`** event is dispatched when the activity comes to the foreground and starts receiving user input.

## Syntax

```
activity.addEventListener('resume', (event) => { })
```

## Event object

A plain [`Event`](../../../api/event.md), with no other fields. `target` is the activity. `cancelable` is `false` and `preventDefault()` has no effect.

## When it is dispatched

Dispatched when the activity comes to the foreground; the callback runs a little after the thing happened.

| Situation | Dispatched in order |
| --- | --- |
| The activity was just created and is shown for the first time | `start`, `resume` |
| The user returns to this app from another app or the home screen | `start`, `resume` |
| The app is opened by a link while in the foreground | `pause`, `resume`; [`openurl`](../application/openurl-event.md) on `application` comes between the two |

- To receive the activity's first `resume`, subscribe in the callback of [`activitycreate`](../application/activitycreate-event.md). Events that happened before you subscribed are not replayed.
- After the dispatch, [`lifecycleState`](lifecyclestate.md) is `'resumed'`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @type {ReturnType<typeof setInterval> | null} */
  let timer = null;

  activity.addEventListener('resume', () => {
    timer = setInterval(() => console.log('Refresh'), 5000);
  });
  activity.addEventListener('pause', () => {
    if (timer !== null) clearInterval(timer);
    timer = null;
  });
});
```

**Effect**: While the activity is in the foreground it prints `Refresh` every 5 seconds; it stops when the activity leaves the foreground and starts again when it returns.

## Corresponding Android API

`Activity.onResume()` and `Lifecycle.Event.ON_RESUME` of AndroidX.

## See also

- [`pause`](pause-event.md): the reverse, the activity leaves the foreground
- [`start`](start-event.md)
- [`lifecycleState`](lifecyclestate.md)
- [Handle activities and their lifecycle](../../guides/activities.md)
