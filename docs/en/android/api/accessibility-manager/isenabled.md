---
type: reference
native: "android.view.accessibility.AccessibilityManager#isEnabled"
---

# `AccessibilityManager`: `isEnabled` property

The read-only **`isEnabled`** property says whether any accessibility service on the phone is on: the screen reader (TalkBack), a service for operating the phone with switches, and also programs that borrow accessibility features, such as password managers.

## Value

A boolean.

- Readable: yes. Every read asks the system for the current state.
- Writable: no.
- `true`: at least one accessibility service is on. `false`: none is on.
- When it changes, [`enabledchange`](enabledchange-event.md) is dispatched.
- To know whether the user is using a screen reader, look at [`isTouchExplorationEnabled`](istouchexplorationenabled.md): when `isEnabled` is `true`, the screen reader is not necessarily on.
- On a Pixel 6 (Android 17), it read `true` after TalkBack was turned on.

## Examples

```js
const manager = application.accessibilityManager;
console.log(typeof manager.isEnabled);
```

**Result**: The console prints `boolean`.

## Corresponding Android API

`AccessibilityManager.isEnabled()`.

## See also

- [`enabledchange`](enabledchange-event.md): when it changes
- [`isTouchExplorationEnabled`](istouchexplorationenabled.md): whether the screen reader is on
