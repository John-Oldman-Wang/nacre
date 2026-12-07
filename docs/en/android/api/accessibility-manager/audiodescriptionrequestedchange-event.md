---
type: reference
native: "android.view.accessibility.AccessibilityManager#addAudioDescriptionRequestedChangeListener"
---

# `AccessibilityManager`: `audiodescriptionrequestedchange` event

The **`audiodescriptionrequestedchange`** event is dispatched when [`isAudioDescriptionRequested`](isaudiodescriptionrequested.md) has changed: the user turned audio description on or off in the system settings.

> **Note**: This event only exists from Android 13. On Android 11 and 12, adding a listener for it raises no error; it is a custom event, and the runtime never dispatches it.

## Syntax

```
application.accessibilityManager.addEventListener('audiodescriptionrequestedchange', (event) => { })
```

## Event object

A plain [`Event`](../event.md). `target` is `application.accessibilityManager`. It can't be canceled and carries no other data. Read `isAudioDescriptionRequested` for the new value.

## When it is dispatched

- The user turned audio description on or off.
- It is dispatched a moment later, not at the instant of the system notification. In the listener, `isAudioDescriptionRequested` already reads the new value.
- On a Pixel 6 (Android 17) it was dispatched once when audio description was turned on, with `isAudioDescriptionRequested` becoming `true`, and once more when it was turned off, going back to `false`.
- After `removeEventListener`, it is no longer received.

## Examples

```js
const manager = application.accessibilityManager;
manager.addEventListener('audiodescriptionrequestedchange', () => {
  if (!('isAudioDescriptionRequested' in manager)) return;
  console.log(manager.isAudioDescriptionRequested ? 'Audio description on' : 'Audio description off');
});
```

**Effect**: From Android 13, when the user turns audio description on, the console prints `Audio description on`; when they turn it off, it prints `Audio description off`.

## Corresponding Android API

`AccessibilityManager.addAudioDescriptionRequestedChangeListener(executor, listener)`. The listener is registered with the system only when the first listener for this event is added in JS.

## See also

- [`isAudioDescriptionRequested`](isaudiodescriptionrequested.md)
- [`highcontrasttextenabledchange`](highcontrasttextenabledchange-event.md): the high contrast text switch
