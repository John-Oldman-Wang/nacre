---
type: reference
native: "android.view.View#requestFocus"
---

# `View`: `focus()` method

The **`focus()`** method makes the view take focus. When a [text field](../edit-text.md) takes focus, the keyboard slides up from the bottom of the screen.

## Syntax

```
focus()
```

### Parameters

None.

### Return value

A boolean: `true` if focus was taken, `false` if it could not be.

The most common reason it cannot be taken: the view's [`focusable`](focusable.md) is not `'focusableInTouchMode'`, and the window is in touch mode (the user is operating the screen with a finger). `focusable` defaults to `'auto'` for most views, so calling `focus()` on a `new TextView()` that is in an activity returns `false`; `EditText` can take focus by default.

### Exceptions

**`DOMException`**

Called while the view is free, it throws `InvalidStateError`: `Failed to execute 'focus': the view is not attached to an activity`.

## Description

- Read [`isFocused`](isfocused.md) right after focus is taken, and it is `true`.
- The [`focus`](focus-event.md) event does not fire on the spot of the call: listeners run only after `focus()` has returned and the currently running code has finished.
- When the view is an `EditText` and its [`showSoftInputOnFocus`](../edit-text/showsoftinputonfocus.md) is `true` (the default), the keyboard slides up. When it is `false`, focus is taken and the keyboard does not slide up.
- When the keyboard is up, it covers the lower part of the activity. To make content move out of the way, see [Move the UI with the keyboard](../../guides/keyboard.md).

## Examples

### Tap a button to start typing

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const edit = new TextView();
  edit.text = 'Change nickname';
  const field = new EditText();
  field.isMultiline = false;

  edit.addEventListener('click', () => {
    console.log(field.focus());
  });

  root.addView(edit);
  root.addView(field);
  e.activity.contentView = root;
});
```

**Effect**: When the user taps "Change nickname", the text field takes focus, the keyboard slides up from the bottom of the screen, and the console prints `true`.

### It cannot be called while the view is free

```js
const field = new EditText();
try {
  field.focus();
} catch (err) {
  console.log(err instanceof DOMException, err.name);
}
```

**Result**: The console prints `true InvalidStateError`.

## Corresponding Android API

`View.requestFocus()`. In Java, calling `requestFocus()` from code does not show the keyboard; here `focus()` shows the keyboard when the text field's `showSoftInputOnFocus` is `true`, with no need to call `InputMethodManager.showSoftInput()` separately.

## See also

- [`blur()`](blur.md): release focus and hide the keyboard
- [`focusable`](focusable.md): whether the view can take focus
- [Build a text field](../../guides/text-input.md#take-focus-and-hide-the-keyboard-from-code)
