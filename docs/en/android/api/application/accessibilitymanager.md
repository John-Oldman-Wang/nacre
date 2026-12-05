---
type: reference
native: "android.content.Context#getSystemService"
---

# `Application`: `accessibilityManager` property

The read-only **`accessibilityManager`** property is the app's [`AccessibilityManager`](../accessibility-manager.md): whether the screen reader and other accessibility services are on, the events for changes, and how long the interface should stay.

## Value

An `AccessibilityManager`.

- Readable: yes. Every read returns the same object; `application.accessibilityManager === application.accessibilityManager` is `true`.
- Writable: no.
- It can be read at the top level of `main.js`, with no need to wait for an activity.

## Examples

```js
const manager = application.accessibilityManager;
console.log(manager instanceof AccessibilityManager, manager.isTouchExplorationEnabled);
```

**Result**: With the screen reader off, the console prints `true false`.

## Corresponding Android API

`Context.getSystemService(AccessibilityManager.class)`.

## See also

- [`AccessibilityManager`](../accessibility-manager.md)
