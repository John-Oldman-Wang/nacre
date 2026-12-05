---
type: reference
---

# `Application`: `activities` property

The read-only **`activities`** property is the activities the app has now.

## Value

An array of [`Activity`](../activity.md), possibly empty.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- The array is frozen. When no activity has been added or removed, you read the same array every time; after an addition or removal, you read a new array.
- It is ordered by when the activities were created, earliest first.
- When the top level of `main.js` runs it is an empty array: the system creates the first activity only after `main.js` has finished running.
- When [`activitycreate`](activitycreate-event.md) is dispatched, the array already contains the new activity.
- When [`activitydestroy`](activitydestroy-event.md) is dispatched, the array still contains the activity; it is removed only after the dispatch.
- After the last activity is closed it is an empty array, and the runtime keeps running as usual.
- It includes only the app's own activities. Activities that a third-party SDK opens itself aren't in it, and `activitycreate` isn't dispatched for them.

To know when it changes, listen for `activitycreate` and `activitydestroy`.

## Examples

```js
console.log('Top level', application.activities.length);

application.addEventListener('activitycreate', (e) => {
  const list = application.activities;
  console.log('Created', list.length, list.includes(e.activity), Object.isFrozen(list));
});
```

**Result**: The console first prints `Top level 0`; when the first activity is created it prints `Created 1 true true`.

## Corresponding Android API

There is no direct Java counterpart. In Java you would record activities yourself in `onActivityCreated` of `Application.ActivityLifecycleCallbacks` and remove them in `onActivityDestroyed`; the runtime keeps this record for JS.

## See also

- [`activitycreate`](activitycreate-event.md), [`activitydestroy`](activitydestroy-event.md)
- [`Activity`](../activity.md)
- [How the runtime works](../how-it-works.md#activities-come-and-go)
