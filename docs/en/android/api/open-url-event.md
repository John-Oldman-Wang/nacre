---
type: reference
native: android.content.Intent
status: partial
---

# `OpenURLEvent`

**`OpenURLEvent`** is the event object of the [`openurl`](application/openurl-event.md) event on `application`: a link opened this app. It carries the address of the link, [`url`](open-url-event/url.md), and the activity that received it, [`activity`](open-url-event/activity.md).

**Inheritance**: [`Event`](../../api/event.md) → `OpenURLEvent`

## Constructor

[`OpenURLEvent()`](open-url-event/constructor.md)

Creates an event object yourself, to dispatch with `dispatchEvent()` and simulate an open in a test. `activity` is required.

## Instance properties

It also inherits the properties of [`Event`](../../api/event.md).

| Property | Description |
| --- | --- |
| [`url`](open-url-event/url.md) <small>read-only</small> | The full address the system gave, as is |
| [`activity`](open-url-event/activity.md) <small>read-only</small> | The activity that received the link |

The properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them; read them directly.

## Which events are this class

| Object | Event |
| --- | --- |
| [`Application`](application.md) | [`openurl`](application/openurl-event.md) |

An `openurl` dispatched by the runtime can't be canceled: `cancelable` is `false` and `preventDefault()` has no effect. `target` is `application`.

## Examples

```js
application.addEventListener('openurl', (e) => {
  console.log(e instanceof OpenURLEvent, e.url, application.activities.includes(e.activity));
});
```

**Effect**: When the app is open and gets opened by `myapp://orders/42`, the console prints `true myapp://orders/42 true`.

## Corresponding Android API

The `Intent` that opens the activity: `url` is the string of `intent.getData()`, and `activity` is the activity that received this `Intent` (the activity whose `getIntent()` it is, or the activity on which `onNewIntent()` is called).

## See also

- [`openurl`](application/openurl-event.md)
- [Handle links that open the app](../guides/open-links.md)
- [`openURL()`](application/openurl.md): the other way around, opening a URL from this app
