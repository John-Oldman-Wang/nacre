---
type: reference
native: "android.view.accessibility.AccessibilityEvent#TYPE_VIEW_ACCESSIBILITY_FOCUSED"
---

# `View`: `accessibilityfocus` event

The **`accessibilityfocus`** event fires after the focus of the screen reader (TalkBack) moves onto a view: the screen reader has started reading this view.

## Syntax

```
view.addEventListener('accessibilityfocus', (event) => { })
```

## Event object

[`Event`](../event.md). `type` is `'accessibilityfocus'` and `target` is the view the screen reader stopped on. It cannot be canceled and carries no other fields.

## When it fires

- After a screen reader user swipes to this view or taps it, and the screen reader's focus moves here.
- After code calls [`performAccessibilityAction('accessibilityFocus')`](performaccessibilityaction.md) and it returns `true`.
- It does not fire on the spot of the focus moving here: listeners run only after the currently running code has finished. When a listener runs, [`isAccessibilityFocused`](isaccessibilityfocused.md) is already `true`.
- It fires only for the view the screen reader stopped on, not for its parent view. It never fires while the screen reader is off.
- Listeners can be added while the view is free, and start receiving the event once it is in an activity.
- Firing triggered by code moving the focus was verified on a Pixel 6 (Android 17) with the screen reader on; firing triggered by the user swiping there is **not verified on a device**.

## Examples

```js
const video = new View();
video.contentDescription = 'Intro video';
video.addEventListener('accessibilityfocus', () => {
  console.log('Screen reader is on the video');
});
video.addEventListener('accessibilityblur', () => {
  console.log('Screen reader left the video');
});
```

**Effect**: Once the view is in an activity, when a screen reader user swipes to it the console prints `Screen reader is on the video`, and when they swipe away it prints `Screen reader left the video`.

## Corresponding Android API

When the screen reader's focus moves here, the system sends an `AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED` on the view. In Java you only see it by installing a `View.AccessibilityDelegate` and overriding `sendAccessibilityEvent()`.

## See also

- [`accessibilityblur`](accessibilityblur-event.md): the screen reader's focus left
- [`isAccessibilityFocused`](isaccessibilityfocused.md): whether the screen reader's focus is here now
