---
type: reference
---

# `OpenURLEvent()` constructor

The **`OpenURLEvent()`** constructor creates an [`OpenURLEvent`](../open-url-event.md).

The `openurl` that `application` dispatches is created by the runtime. If you create one yourself and dispatch it on `application`, the `openurl` listeners are called and nothing happens on the system side. Use it to simulate an open in a test.

## Syntax

```
new OpenURLEvent(type, { activity })
new OpenURLEvent(type, { url, activity, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string by `String()`. To simulate `openurl`, write `'openurl'`.

**`options.url`**

Optional, corresponds to [`url`](url.md). Converted to a string by `String()`, and `null` gives an empty string. If omitted, it is the empty string `''`.

**`options.activity`**

Required, corresponds to [`activity`](activity.md). An [`Activity`](../activity.md), put into the event object as is, without conversion.

An `Activity` can't be created with `new`; get one from [`activitycreate`](../application/activitycreate-event.md) or [`application.activities`](../application/activities.md).

**`options.cancelable`**

Optional, a boolean, converted by truthiness. If omitted, it is `false`.

### Return value

The new `OpenURLEvent`.

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'OpenURLEvent': 1 argument required, but only 0 present.`
- No `activity` given, or the whole options is `null` or `undefined`: `Failed to construct 'OpenURLEvent': init.activity must be an Activity, got undefined`.
- `activity` is not an activity: for example, passing `{}` throws `Failed to construct 'OpenURLEvent': init.activity must be an Activity, got Object`.
- Called as a function, without `new`.

## Examples

```js
application.addEventListener('openurl', (e) => {
  console.log('Opened', e.url);
});

application.addEventListener('activitycreate', (e) => {
  application.dispatchEvent(new OpenURLEvent('openurl', {
    url: 'myapp://orders/42',
    activity: e.activity,
  }));
});
```

**Effect**: When the system has created the activity, the console prints `Opened myapp://orders/42`. Nothing happens on the system side.

## Corresponding Android API

There is no corresponding system API. When an activity receives an `Intent` with an address, the runtime creates this event object.

## See also

- [`OpenURLEvent`](../open-url-event.md)
- [`openurl`](../application/openurl-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you created yourself
