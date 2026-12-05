---
type: reference
native: "android.app.Application.ActivityLifecycleCallbacks#onActivityPostCreated"
---

# `ActivityEvent`: `activity` property

The read-only **`activity`** property is the activity the event is about: in `activitycreate` it is the activity that was just created, and in `activitydestroy` it is the activity about to be destroyed.

## Value

An [`Activity`](../activity.md).

- Read-only. Assigning to it throws `TypeError`.
- The same activity is the same object in all of its events: `e.activity` of `activitycreate`, the entry in [`application.activities`](../application/activities.md), and `e.activity` of [`openurl`](../application/openurl-event.md) can be compared with `===`, and can be used as keys of a `Map` or `WeakMap`.
- In `activitycreate`, its [`lifecycleState`](../activity/lifecyclestate.md) is `'created'`, and [`contentView`](../activity/contentview.md) and [`windowInsets`](../activity/windowinsets.md) are `null`.
- In `activitydestroy`, it is still in `application.activities` and `contentView` is still the original content; it is removed only after the callbacks have run. See [`activitydestroy`](../application/activitydestroy-event.md).

## Examples

```js
/** @type {WeakMap<Activity, number>} */
const createdAt = new WeakMap();

application.addEventListener('activitycreate', (e) => {
  createdAt.set(e.activity, performance.now());
});

application.addEventListener('activitydestroy', (e) => {
  const start = createdAt.get(e.activity);
  if (start === undefined) return;
  console.log('Activity lived', Math.round(performance.now() - start), 'ms');
});
```

**Effect**: When the activity is closed with the back button, the console prints the number of milliseconds from when the activity was created to when it was destroyed.

## Corresponding Android API

The `activity` parameter of the callbacks of `Application.ActivityLifecycleCallbacks`.

## See also

- [`ActivityEvent`](../activity-event.md)
- [`Activity`](../activity.md)
- [`application.activities`](../application/activities.md)
