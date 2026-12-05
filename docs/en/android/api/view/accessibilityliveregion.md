---
type: reference
native: "android.view.View#setAccessibilityLiveRegion"
---

# `View`: `accessibilityLiveRegion` property

The **`accessibilityLiveRegion`** property says whether the screen reader (TalkBack) should read this view's content out by itself when it changes, without the user moving the screen reader here. It suits notices that change by themselves: a form's error message, a countdown, a loading state.

## Value

One of the strings below:

| Value | Effect |
| --- | --- |
| `'none'` | Doesn't speak by itself when the content changes |
| `'polite'` | Waits for the screen reader to finish what it is reading, then says the change |
| `'assertive'` | Interrupts what is being read and says the change right away |

- Readable: yes.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system.
- Default: `'none'`.
- Most notices use `'polite'`. Use `'assertive'` only where not knowing immediately would cause a problem (such as a failed payment).
- When and what the screen reader actually says is **not verified on a device**.

### Invalid values

It doesn't throw. The console prints a warning listing all the available names, and the value doesn't change:

```
[Nacre] accessibilityLiveRegion has no value "off"; expected one of: none / polite / assertive, ignored
```

## Examples

```js
const error = new TextView();
error.textColor = '#cc0000';
error.accessibilityLiveRegion = 'polite';
const submit = new TextView();
submit.text = 'Submit';
submit.addEventListener('click', () => {
  error.text = 'Invalid phone number';
});
console.log(error.accessibilityLiveRegion);
```

**Result**: The console prints `polite`. After it is put in an activity, tapping "Submit" makes the error message appear, and the screen reader finishes what it is reading and then says "Invalid phone number". The spoken part is **not verified on a device**.

## Corresponding Android API

`View.setAccessibilityLiveRegion(int)` and `getAccessibilityLiveRegion()`. `View.ACCESSIBILITY_LIVE_REGION_POLITE` is written `'polite'`, and the others likewise.

## See also

- [`AccessibilityManager`: `interrupt()`](../accessibility-manager/interrupt.md): interrupt what the screen reader is reading
- [Make the screen reader read your interface correctly](../../guides/accessibility.md)
