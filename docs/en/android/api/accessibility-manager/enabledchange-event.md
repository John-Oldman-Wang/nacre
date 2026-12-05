---
type: reference
native: "android.view.accessibility.AccessibilityManager#addAccessibilityStateChangeListener"
---

# `AccessibilityManager`: `enabledchange` event

The **`enabledchange`** event is dispatched when [`isEnabled`](isenabled.md) has changed: the first accessibility service was turned on, or the last one was turned off.

## Syntax

```
application.accessibilityManager.addEventListener('enabledchange', (event) => { })
```

## Event object

An [`Event`](../../../api/event.md). `target` is `application.accessibilityManager`. It can't be canceled and carries no other data. Read `isEnabled` for the new value.

## When it is dispatched

- Accessibility services went from none on to some on, or the other way around.
- It is dispatched a moment later, not at the instant of the system notification.
- On a Pixel 6 (Android 17) it was dispatched at least once while TalkBack was turned on and off. How many times it is dispatched for turning on and for turning off is **not verified on a device**.
- After `removeEventListener`, it is no longer received.

## Examples

```js
const manager = application.accessibilityManager;
manager.addEventListener('enabledchange', () => {
  console.log('Accessibility services', manager.isEnabled ? 'on' : 'all off');
});
```

**Effect**: When an accessibility service is switched on or off, the console prints the current state.

## Corresponding Android API

`AccessibilityManager.addAccessibilityStateChangeListener()`. The listener is registered with the system only when the first listener for this event is added in JS.

## See also

- [`isEnabled`](isenabled.md)
- [`touchexplorationenabledchange`](touchexplorationenabledchange-event.md): the screen reader switch
