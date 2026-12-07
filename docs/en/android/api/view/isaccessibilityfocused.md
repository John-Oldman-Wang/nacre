---
type: reference
native: "android.view.View#isAccessibilityFocused"
---

# `View`: `isAccessibilityFocused` property

The read-only **`isAccessibilityFocused`** property indicates whether the focus of the screen reader (TalkBack) is on this view now. The screen reader's focus is the view the screen reader is reading, marked on the screen with a frame drawn around it; it is a different thing from input focus ([`isFocused`](isfocused.md)).

## Value

A boolean, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is `null` while the view is free. It is also `null` after the view is removed from an activity.
- While in an activity: `true` if the screen reader's focus is on it, `false` if not. While the screen reader is off, it is always `false`.
- Read right after [`performAccessibilityAction('accessibilityFocus')`](performaccessibilityaction.md) moves the focus here and returns `true`, it is `true`; read right after `'clearAccessibilityFocus'`, it is `false`. Both were verified on a Pixel 6 (Android 17) with the screen reader on.
- [`accessibilityfocus`](accessibilityfocus-event.md) and [`accessibilityblur`](accessibilityblur-event.md) fire when it changes.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const title = new TextView();
  title.text = 'Order submitted';
  console.log(title.isAccessibilityFocused);
  e.activity.contentView = title;
  console.log(title.isAccessibilityFocused);
});
```

**Result**: The console first prints `null` (it is not in an activity yet), then `false` (the screen reader hasn't stopped on it yet).

## Corresponding Android API

`View.isAccessibilityFocused()`.

## See also

- [`accessibilityfocus`](accessibilityfocus-event.md), [`accessibilityblur`](accessibilityblur-event.md): the screen reader's focus arrived, left
- [`performAccessibilityAction()`](performaccessibilityaction.md): move the screen reader's focus from code
- [`isFocused`](isfocused.md): input focus
