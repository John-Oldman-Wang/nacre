---
type: reference
native: "android.view.View#performAccessibilityAction"
---

# `View`: `performAccessibilityAction()` method

The **`performAccessibilityAction()`** method performs a standard screen reader (TalkBack) action on the view from code, the same as when a screen reader user does it: it first dispatches the [`accessibilityaction`](accessibilityaction-event.md) event, and if no listener cancels it, the system then does the default step of the action. It means the same as `element.click()` on the web: do from code what the user would do, and listeners still receive the event.

## Syntax

```
performAccessibilityAction(action)
```

### Parameters

**`action`**

The name of a standard action, a string: one of the names in the table of [`accessibilityActions`](accessibilityactions.md#value), such as `'click'` or `'accessibilityFocus'`. It is converted as a string (`String()`) first.

Custom actions can't be performed this way: `{ custom: 'delete' }` converted to a string isn't a name in the table, and throws `TypeError`.

### Return value

A boolean: whether the action was performed.

- A listener called `preventDefault()`: returns `true`, and the system doesn't do the default step.
- Not canceled: the system does the default step, and it returns `true` if that succeeded, or `false` if this view can't do it.

What the default step is for a few common actions:

| Action | Default step |
| --- | --- |
| `'click'` | On a tappable view, dispatches [`click`](click-event.md) and returns `true`; on a view that can't be tapped, returns `false` |
| `'longClick'` | On a view that can be long-pressed, dispatches [`longclick`](longclick-event.md) and returns `true`; otherwise returns `false`. **Not verified on a device** |
| `'accessibilityFocus'` | While the screen reader is on, moves the screen reader's focus to this view and returns `true`; while the screen reader is off, returns `false` |
| `'clearAccessibilityFocus'` | When the screen reader's focus is on this view, removes it and returns `true` |

Other actions follow the view's own behavior on Android; for actions the view doesn't do, it returns `false`.

### Exceptions

**`TypeError`**

- No argument passed: `Failed to execute 'performAccessibilityAction' on 'View': 1 argument required, but only 0 present.`
- The name isn't recognized; all the names available on this version of the system are listed: `performAccessibilityAction has no value "clik"; expected one of: accessibilityFocus / clearAccessibilityFocus / …`

**`DOMException`**

Called while the view is free, throws `InvalidStateError`: `Failed to execute 'performAccessibilityAction': the view is not attached to an activity`. When the name isn't recognized, the `TypeError` above is thrown first.

## Description

- `accessibilityaction` is dispatched on the spot at the call: before `performAccessibilityAction()` returns, the listeners have already run. If a listener changes a state such as [`accessibilityChecked`](accessibilitychecked.md), it already has the new value when the call returns.
- `click` and `longclick` aren't dispatched on the spot: their listeners run only after the call returns and the current code finishes. The same as [`performClick()`](performclick.md).
- The event is dispatched whether or not the view can do the action.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const send = new TextView();
  send.text = 'Send';
  send.addEventListener('accessibilityaction', (ev) => console.log('Action', ev.action));
  send.addEventListener('click', () => console.log('Tapped'));
  e.activity.contentView = send;
  console.log(send.performAccessibilityAction('click'));
});
```

**Result**: The console prints `Action click`, `true` and `Tapped`, in that order.

## Corresponding Android API

`View.performAccessibilityAction(int action, Bundle arguments)`. `AccessibilityNodeInfo.ACTION_CLICK` is written `'click'`, and the others likewise. Actions that take arguments (`arguments`) aren't in the table.

## See also

- [`accessibilityaction`](accessibilityaction-event.md)
- [`accessibilityActions`](accessibilityactions.md): which actions the screen reader offers on the view
- [`performClick()`](performclick.md): dispatches only `click`
