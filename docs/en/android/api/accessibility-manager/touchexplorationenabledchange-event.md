---
type: reference
native: "android.view.accessibility.AccessibilityManager#addTouchExplorationStateChangeListener"
---

# `AccessibilityManager`: `touchexplorationenabledchange` event

The **`touchexplorationenabledchange`** event is dispatched when [`isTouchExplorationEnabled`](istouchexplorationenabled.md) has changed. It is dispatched when the user turns the screen reader (TalkBack) on or off.

## Syntax

```
application.accessibilityManager.addEventListener('touchexplorationenabledchange', (event) => { })
```

## Event object

An [`Event`](../../../api/event.md). `target` is `application.accessibilityManager`. It can't be canceled and carries no other data. Read `isTouchExplorationEnabled` for the new value.

## When it is dispatched

- Touch exploration was turned on or off.
- It is dispatched a moment later, not at the instant of the system notification. Reading `isTouchExplorationEnabled` in the listener already gives the new value.
- On a Pixel 6 (Android 17) it was dispatched when TalkBack was turned on, with `isTouchExplorationEnabled` becoming `true`; it was dispatched once more when TalkBack was turned off, with the value going back to `false`.
- After `removeEventListener`, it is no longer received.

## Examples

```js
const manager = application.accessibilityManager;
manager.addEventListener('touchexplorationenabledchange', () => {
  console.log(manager.isTouchExplorationEnabled ? 'Screen reader turned on' : 'Screen reader turned off');
});
```

**Effect**: When the user turns the screen reader on, the console prints `Screen reader turned on`; when they turn it off, it prints `Screen reader turned off`.

## Corresponding Android API

`AccessibilityManager.addTouchExplorationStateChangeListener()`. The listener is registered with the system only when the first listener for this event is added in JS.

## See also

- [`isTouchExplorationEnabled`](istouchexplorationenabled.md)
- [`enabledchange`](enabledchange-event.md): any accessibility service switched on or off
