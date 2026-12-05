---
type: reference
native: android.app.Application.ActivityLifecycleCallbacks
status: partial
---

# `ActivityEvent`

**`ActivityEvent`** is the event object of the two events on `application` that report activities coming and going. It carries the activity the event is about: [`activity`](activity-event/activity.md).

An activity is a window the system creates for the app; the interface lives in it. See [`Activity`](activity.md).

**Inheritance**: [`Event`](../../api/event.md) → `ActivityEvent`

## Constructor

[`ActivityEvent()`](activity-event/constructor.md)

Creates an event object yourself, to dispatch with `dispatchEvent()` and simulate in tests. `activity` is required.

## Instance properties

Also inherits the properties of [`Event`](../../api/event.md).

| Property | Description |
| --- | --- |
| [`activity`](activity-event/activity.md) <small>read-only</small> | The activity that was created or is about to be destroyed |

The property is on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get it, so read it directly.

## Which events use this class

| Object | Events |
| --- | --- |
| [`Application`](application.md) | [`activitycreate`](application/activitycreate-event.md), [`activitydestroy`](application/activitydestroy-event.md) |

These two events, dispatched by the runtime, can't be canceled: `cancelable` is `false` and `preventDefault()` has no effect. `target` is `application`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e instanceof ActivityEvent, e.activity.lifecycleState);
});
```

**Effect**: When the system creates an activity, the console prints `true created`.

## Corresponding Android API

`onActivityPostCreated(activity, savedInstanceState)` and `onActivityDestroyed(activity)` of `Application.ActivityLifecycleCallbacks`. In Java the activity is a parameter of the callback; here it is a property of the event object. `savedInstanceState` is not on the event.

## See also

- [`activitycreate`](application/activitycreate-event.md), [`activitydestroy`](application/activitydestroy-event.md)
- [`Activity`](activity.md)
- [Handle activities and their lifecycle](../guides/activities.md)
