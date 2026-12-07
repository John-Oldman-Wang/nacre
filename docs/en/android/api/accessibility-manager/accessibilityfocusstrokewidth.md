---
type: reference
native: "android.view.accessibility.AccessibilityManager#getAccessibilityFocusStrokeWidth"
---

# `AccessibilityManager`: `accessibilityFocusStrokeWidth` property

The read-only **`accessibilityFocusStrokeWidth`** property is how thick the line of the screen reader's focus box is. When the screen reader (TalkBack) reads something on the screen, it draws a box around it; that box is the screen reader's focus box. When an app draws its own box meaning "the screen reader is reading this", it uses this thickness to look the same as the one the system draws.

> **Note**: This property only exists from Android 12. On Android 11 it is missing; check `'accessibilityFocusStrokeWidth' in manager` before using it.

## Value

A number in [dp](../units.md), possibly fractional.

- Readable: yes. Every read asks the system for the current value.
- Writable: no. Assigning to it throws `TypeError`.
- On a Pixel 6 (Android 17) it reads about 4.19 dp (the system gives 11 pixels, and the screen density is 2.625).
- The system doesn't announce changes to it, so there is no change event. Read it again when you need it.
- The color of the box is [`accessibilityFocusColor`](accessibilityfocuscolor.md).

## Examples

```js
const manager = application.accessibilityManager;
const width = manager.accessibilityFocusStrokeWidth;
if (width !== undefined) {
  console.log('Focus box is ' + width.toFixed(1) + ' dp thick');
}
```

**Result**: From Android 12 the console prints the thickness of the box, for example `Focus box is 4.2 dp thick` on a Pixel 6; on Android 11 it prints nothing.

## Corresponding Android API

`AccessibilityManager.getAccessibilityFocusStrokeWidth()`, turned into a read-only property. Java gives pixels; here it is converted to dp with the screen density.

## See also

- [`accessibilityFocusColor`](accessibilityfocuscolor.md): the color of the box
- [Units](../units.md): dp and pixels
