---
type: reference
native: "android.app.Activity#finish"
---

# `Activity`: `finish()` method

The **`finish()`** method closes the activity. The task the activity belongs to stays in the recent apps screen.

A task is the group the system keeps of the activities an app opened, in the order they were opened; one card in the recent apps screen is one task.

## Syntax

```
finish()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

**`DOMException`**

Called after the activity is destroyed, it throws `InvalidStateError`: `Failed to execute 'finish' on 'Activity': the activity has been destroyed`.

## Description

- It doesn't close the activity on the spot. After the call returns, the system destroys the activity and [`application`](../application.md) dispatches [`activitydestroy`](../application/activitydestroy-event.md).
- When it closes the app's last activity, the screen goes back to the home screen, the runtime keeps running, and the state in JS is all still there. When the user opens the app again, the system creates a new activity and dispatches a new [`activitycreate`](../application/activitycreate-event.md); `main.js` doesn't run again.
- To also remove the task from the recent apps screen, use [`finishAndRemoveTask()`](finishandremovetask.md). To go back to the home screen without closing the activity, use [`moveTaskToBack()`](movetasktoback.md).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const close = new TextView();
  close.text = 'Close';
  close.textSize = 24;
  close.addEventListener('click', () => activity.finish());
  activity.contentView = close;
});

application.addEventListener('activitydestroy', () => {
  console.log('The activity was closed');
});
```

**Effect**: When the user taps "Close", the activity closes, the screen goes back to the home screen, and the console prints `The activity was closed`.

## Corresponding Android API

`Activity.finish()`.

## See also

- [`finishAndRemoveTask()`](finishandremovetask.md): close the activity and remove the task too
- [`moveTaskToBack()`](movetasktoback.md): go to the background without closing the activity
- [`activitydestroy`](../application/activitydestroy-event.md)
- [Handling activities and their lifecycle](../../guides/activities.md#opening-again-after-the-activity-is-closed)
