---
type: reference
native: "android.app.Activity#onStop"
---

# `Activity`: `stop` event

The **`stop`** event is dispatched when the activity is no longer visible.

## Syntax

```
activity.addEventListener('stop', (event) => { })
```

## Event object

A plain [`Event`](../../../api/event.md), with no other fields. `target` is the activity. `cancelable` is `false` and `preventDefault()` has no effect.

## When it is dispatched

Dispatched when the activity goes from visible to not visible; the callback runs a little after the thing happened. It is preceded by [`pause`](pause-event.md).

| Situation | Dispatched in order |
| --- | --- |
| The user switches to another app, or the app opens another app (for example [`openURL()`](../application/openurl.md) opens a browser) | `pause`, `stop` |
| The activity is closed | `pause`, `stop`; [`activitydestroy`](../application/activitydestroy-event.md) on `application` comes before `stop` |

- When switching to another app, after the dispatch [`lifecycleState`](lifecyclestate.md) is `'created'`.
- When the activity is closed, `stop` is dispatched only after `activitydestroy`, and in the callback `lifecycleState` is already `'destroyed'` and [`contentView`](contentview.md) is `null`. Do whatever must happen before the activity is destroyed in `activitydestroy`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('stop', () => {
    console.log(activity.lifecycleState === 'destroyed' ? 'Activity closed' : 'Activity went to the background');
  });
});
```

**Effect**: When you switch to another app it prints `Activity went to the background`; when the activity is closed it prints `Activity closed`.

## Corresponding Android API

`Activity.onStop()` and `Lifecycle.Event.ON_STOP` of AndroidX.

## See also

- [`start`](start-event.md): the reverse, the activity is visible
- [`activitydestroy`](../application/activitydestroy-event.md)
- [`lifecycleState`](lifecyclestate.md)
- [Handle activities and their lifecycle](../../guides/activities.md)
