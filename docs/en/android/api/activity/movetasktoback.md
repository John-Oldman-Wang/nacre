---
type: reference
native: "android.app.Activity#moveTaskToBack"
---

# `Activity`: `moveTaskToBack()` method

The **`moveTaskToBack()`** method moves the task the activity belongs to to the back; the screen goes back to the home screen or the previous app, and the activity isn't closed. The effect is the same as the user going home. For what a task is, see [`finish()`](finish.md).

## Syntax

```
moveTaskToBack()
moveTaskToBack({ nonRoot })
```

### Parameters

**`options`**

Optional, an object. Not passing it, or passing `null` or `undefined`, counts as an empty object.

**`options.nonRoot`**

A boolean, converted with `Boolean()`; default `false`.

- `false`: moves only when this activity is the first activity of its task; when it isn't, does nothing and returns `false`.
- `true`: moves whatever position this activity has in the task.

### Return value

A boolean: `true` if the task was moved to the back, or was already at the back; `false` if it wasn't moved.

### Exceptions

**`TypeError`**

`options` isn't an object: `Failed to execute 'moveTaskToBack' on 'Activity': the options are not an object, got true`.

**`DOMException`**

Called after the activity is destroyed, it throws `InvalidStateError`: `Failed to execute 'moveTaskToBack' on 'Activity': the activity has been destroyed`.

## Description

- The activity isn't closed, and the state in JS is all still there. The activity leaves the foreground, dispatches [`pause`](pause-event.md) and [`stop`](stop-event.md), and [`lifecycleState`](lifecyclestate.md) becomes `'created'`.
- When the user opens the app again from the home screen or the recent apps screen, they come back to the same activity: [`start`](start-event.md) and [`resume`](resume-event.md) are dispatched, and [`activitycreate`](../application/activitycreate-event.md) is not.

## Examples

### Going to the background on back without closing the activity

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('back', () => {
    console.log(activity.moveTaskToBack());
  });
});
```

**Effect**: When the user presses back, the app goes to the background without closing the activity, and the console prints `true`. Opening the app again comes back to the same activity.

## Corresponding Android API

`Activity.moveTaskToBack(boolean nonRoot)`. Java passes the argument by position; here it is `nonRoot` in the options, `false` when not passed.

## See also

- [`finish()`](finish.md): close the activity
- [`handlesBack`](handlesback.md): handle the back key in JS
- [Handling activities and their lifecycle](../../guides/activities.md#knowing-when-the-activity-goes-to-the-background-and-returns-to-the-foreground)
