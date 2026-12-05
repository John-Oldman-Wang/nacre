---
type: reference
native: "android.view.accessibility.AccessibilityManager#isTouchExplorationEnabled"
---

# `AccessibilityManager`: `isTouchExplorationEnabled` property

The read-only **`isTouchExplorationEnabled`** property says whether **touch exploration** is on. While touch exploration is on, whatever the finger touches on the screen is read out by the system, and a double tap is what counts as a click. While the screen reader (TalkBack) is on, it is always `true`, so use it to tell whether the user is using a screen reader.

## Value

A boolean.

- Readable: yes. Every read asks the system for the current state.
- Writable: no.
- When it changes, [`touchexplorationenabledchange`](touchexplorationenabledchange-event.md) is dispatched.
- On a Pixel 6 (Android 17), it became `true` within 10 seconds after TalkBack was turned on, and went back to `false` after it was turned off.

## Examples

```js
const manager = application.accessibilityManager;
if (manager.isTouchExplorationEnabled) {
  console.log('Screen reader is on');
}
```

**Effect**: With the screen reader on, the console prints `Screen reader is on`.

## Corresponding Android API

`AccessibilityManager.isTouchExplorationEnabled()`.

## See also

- [`touchexplorationenabledchange`](touchexplorationenabledchange-event.md): when it changes
- [`isEnabled`](isenabled.md): whether any accessibility service is on
