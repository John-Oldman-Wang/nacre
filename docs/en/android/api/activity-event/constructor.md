---
type: reference
---

# `ActivityEvent()` constructor

The **`ActivityEvent()`** constructor creates an [`ActivityEvent`](../activity-event.md).

Events of this kind dispatched by `application` are created by the runtime. Create one yourself to simulate activities coming and going in tests with `dispatchEvent()`.

## Syntax

```
new ActivityEvent(type, { activity })
new ActivityEvent(type, { activity, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. `application` dispatches `'activitycreate'` and `'activitydestroy'`.

**`options.activity`**

Required. Corresponds to [`activity`](activity.md). An [`Activity`](../activity.md), put into the event object as is, without conversion.

`Activity` can't be created with `new`; take one from [`activitycreate`](../application/activitycreate-event.md) or [`application.activities`](../application/activities.md).

**`options.cancelable`**

Optional, a boolean, converted by truthiness. `false` if not given.

### Return value

The new `ActivityEvent`.

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'ActivityEvent': 1 argument required, but only 0 present.`
- `activity` not given, or the whole options is `null` or `undefined`: `Failed to construct 'ActivityEvent': init.activity must be an Activity, got undefined`.
- `activity` is not an activity: for example, passing `{}` throws `Failed to construct 'ActivityEvent': init.activity must be an Activity, got Object`.
- Called as a function, without `new`.

## Description

An event you dispatch yourself only calls the listeners. Dispatching an `activitycreate` you built yourself doesn't create an activity, and `application.activities` doesn't change.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const copy = new ActivityEvent('mytest', { activity: e.activity });
  console.log(copy.activity === e.activity, copy.cancelable);
});
```

**Result**: When the system creates an activity, the console prints `true false`.

## Corresponding Android API

There is no corresponding system API. The runtime creates this event object when the system calls `onActivityPostCreated` and `onActivityDestroyed` of `Application.ActivityLifecycleCallbacks`.

## See also

- [`ActivityEvent`](../activity-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you built yourself
