---
type: reference
native: "android.text.TextWatcher#afterTextChanged"
---

# `EditText`: `input` event

The **`input`** event fires after the user has changed the content of the text field.

## Syntax

```
field.addEventListener('input', (event) => { })
```

## Event object

[`Event`](../../../api/event.md). `type` is `'input'` and `target` is this text field. It cannot be canceled.

The event object does not carry the content. Read the content as it is after the change from [`field.text`](text.md).

## When it fires

- It fires after the user has changed the content by typing, deleting, or pasting.
- It does not fire on the spot of the change: listeners run only after the system has made the change and the currently running code has finished. The `field.text` you read in a listener is the content at the time the listener runs.
- Writing `text` from code does not fire it.
- To stop a change before it is made, use [`beforeinput`](beforeinput-event.md).
- Listeners can be added while the view is free, and start receiving the event once it is in an activity.

## Examples

```js
const field = new EditText();
const counter = new TextView();
field.maxLength = 140;
counter.text = '0 / 140';
field.addEventListener('input', () => {
  counter.text = field.text.length + ' / 140';
});
```

**Effect**: Once both views are in an activity, each time the user changes the content, `counter` shows the current character count, such as `12 / 140`.

## Corresponding Android API

`afterTextChanged()` of the `TextWatcher` installed with `TextView.addTextChangedListener()`. In Java it is also called when code calls `setText()`; here, writing `text` from code does not fire `input`.

## See also

- [`beforeinput`](beforeinput-event.md): before the change
- [`text`](text.md): read the content
- [Build a text field](../../guides/text-input.md#do-something-after-each-input)
