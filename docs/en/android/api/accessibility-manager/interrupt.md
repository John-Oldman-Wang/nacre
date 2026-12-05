---
type: reference
native: "android.view.accessibility.AccessibilityManager#interrupt"
---

# `AccessibilityManager`: `interrupt()` method

The **`interrupt()`** method makes accessibility services such as the screen reader stop what they are reading.

## Syntax

```
interrupt()
```

### Parameters

None.

### Return value

`undefined`.

### Exceptions

None.

## Description

- It does nothing when no accessibility service is on.
- Calling it with TalkBack on doesn't throw; this was verified on a Pixel 6 (Android 17). Whether the screen reader actually stops is **not verified on a device**.
- It is not a view method; it can be called at any time.

## Examples

```js
const manager = application.accessibilityManager;
if (manager.isTouchExplorationEnabled) {
  manager.interrupt();
}
```

**Effect**: With the screen reader on, the screen reader stops what it is reading. **Not verified on a device.**

## Corresponding Android API

`AccessibilityManager.interrupt()`. Java throws `IllegalStateException` when no accessibility service is on; in JS it does nothing then.

## See also

- [`AccessibilityManager`](../accessibility-manager.md)
- [`accessibilityLiveRegion`](../view/accessibilityliveregion.md): have the screen reader read out content when it changes
