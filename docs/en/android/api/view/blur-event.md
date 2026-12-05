---
type: reference
native: "android.view.View.OnFocusChangeListener#onFocusChange"
---

# `View`: `blur` event

The **`blur`** event fires after a view loses focus.

## Syntax

```
view.addEventListener('blur', (event) => { })
```

## Event object

[`Event`](../../../api/event.md). `type` is `'blur'` and `target` is the view that lost focus. It cannot be canceled and carries no other fields.

## When it fires

- After code calls [`blur()`](blur.md) and releases the focus of this view.
- After focus moved to another view, for example after pressing Next on the keyboard in a text field.
- It does not fire on the spot of losing focus: listeners run only after the currently running code has finished. When a listener runs, [`isFocused`](isfocused.md) is already `false`.
- It fires only for the view that lost focus, not for its parent view.
- Listeners can be added while the view is free, and start receiving the event once it is in an activity.

## Examples

### Check the content when leaving a text field

```js
const email = new EditText();
email.inputType = 'email';
email.isMultiline = false;
const hint = new TextView();
email.addEventListener('blur', () => {
  hint.text = email.text.includes('@') ? '' : 'An email address needs an @';
});
```

**Effect**: Once both views are in an activity, when the user has filled in the email and focus leaves the text field, a hint is shown in `hint` if the content has no `@`.

## Corresponding Android API

`onFocusChange(v, hasFocus)` of the `OnFocusChangeListener` installed with `View.setOnFocusChangeListener()`: when `hasFocus` is `false`, `blur` fires here.

## See also

- [`focus`](focus-event.md): taking focus
- [`blur()`](blur.md): release focus from code
