---
type: reference
native: "android.app.Application.ActivityLifecycleCallbacks#onActivityPostCreated"
---

# `Application`: `activitycreate` event

The **`activitycreate`** event is dispatched when the system has created an activity and hasn't drawn the first frame yet. The code that builds the interface goes in the callback of this event.

## Syntax

```
application.addEventListener('activitycreate', (event) => { })
```

## Event object

[`ActivityEvent`](../activity-event.md):

| Field | Type | Meaning |
| --- | --- | --- |
| [`activity`](../activity-event/activity.md) | [`Activity`](../activity.md) | The activity that was created |

`target` is `application`. `cancelable` is `false`, and `preventDefault()` has no effect.

## When it is dispatched

It is dispatched **immediately** after the system has created the activity (the activity's `onCreate` has finished) and before the activity is shown: only after the callback finishes does the system go on to show the activity.

- **The first activity arrives only after the top level of `main.js` has finished running.** So a listener registered at the top level is sure to receive the first activity.
- **Content written to [`contentView`](../activity/contentview.md) in the callback is in time for the first frame**, so it is there when the activity is first shown (measured on a Pixel 6 (Android 17)).
- **The `start` and `resume` listeners added in the callback receive the activity's first `start` and `resume`.** Events that happened on the activity before you subscribed aren't replayed, so subscribe to the activity's events in this callback.
- When it is dispatched, the activity is already in [`application.activities`](activities.md).
- At this moment the activity's [`lifecycleState`](../activity/lifecyclestate.md) is `'created'`, [`windowInsets`](../activity/windowinsets.md) is `null` (the window isn't attached to the screen yet, so the insets wait for the first [`windowinsetschange`](../activity/windowinsetschange-event.md)), and `contentView` is `null`.
- If the activity was opened by a link, [`openurl`](openurl-event.md) is dispatched after this event.
- It is dispatched once for every new activity. When the last activity has been closed and the user opens the app again, if the process is still there `main.js` doesn't run again, and only a new `activitycreate` is dispatched.
- A configuration change (rotating the screen, switching dark mode) doesn't recreate the activity, so it doesn't cause another dispatch.
- It is dispatched only for the app's own activities. Activities a third-party SDK opens itself have no such event.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  console.log(activity.lifecycleState, activity.windowInsets, application.activities.length);

  const label = new TextView();
  label.text = 'Text that is there in the first frame';
  label.paddingTop = 80;
  activity.contentView = label;

  activity.addEventListener('resume', () => console.log('Now in the foreground'));
});
```

**Effect**

- When the activity is created, the console prints `created null 1`.
- "Text that is there in the first frame" is there when the activity is first shown.
- Then the console prints `Now in the foreground`.

## Corresponding Android API

`Application.ActivityLifecycleCallbacks.onActivityPostCreated()`. In Java you usually call `setContentView()` in the `onCreate()` of an activity subclass; JS doesn't write activity subclasses, and writes `activity.contentView` in this event instead.

## See also

- [`activitydestroy`](activitydestroy-event.md): when an activity is about to be destroyed
- [`ActivityEvent`](../activity-event.md)
- [`Activity`](../activity.md)
- [How the runtime works](../how-it-works.md#activities-come-and-go)
- [Handle activities and their lifecycle](../../guides/activities.md)
