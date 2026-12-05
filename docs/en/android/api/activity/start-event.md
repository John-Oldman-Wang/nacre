---
type: reference
native: "android.app.Activity#onStart"
---

# `Activity`: `start` event

The **`start`** event is dispatched when the activity becomes visible.

## Syntax

```
activity.addEventListener('start', (event) => { })
```

## Event object

A plain [`Event`](../../../api/event.md), with no other fields. `target` is the activity. `cancelable` is `false` and `preventDefault()` has no effect.

## When it is dispatched

Dispatched when the activity goes from not visible to visible; the callback runs a little after the thing happened. It is usually followed directly by [`resume`](resume-event.md).

| Situation | Dispatched in order |
| --- | --- |
| The activity was just created and is shown for the first time | `start`, `resume` |
| The user returns to this app from another app or the home screen | `start`, `resume` |

- To receive the activity's first `start`, subscribe in the callback of [`activitycreate`](../application/activitycreate-event.md). Events that happened before you subscribed are not replayed.
- What you read from [`lifecycleState`](lifecyclestate.md) in the callback is the state at the moment you read it, which may already have moved on.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('start', () => console.log('Visible'));
  activity.addEventListener('stop', () => console.log('No longer visible'));
});
```

**Effect**: When the activity is first shown, it prints `Visible`. When you switch to another app it prints `No longer visible`, and when you switch back it prints `Visible` again.

## Corresponding Android API

`Activity.onStart()` and `Lifecycle.Event.ON_START` of AndroidX. JS doesn't subclass activities; listen for this event on the activity.

## See also

- [`stop`](stop-event.md): the reverse, the activity is no longer visible
- [`resume`](resume-event.md)
- [`lifecycleState`](lifecyclestate.md)
- [Handle activities and their lifecycle](../../guides/activities.md)
