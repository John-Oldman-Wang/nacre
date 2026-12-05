---
type: reference
native: "android.widget.TextView#onSelectionChanged"
---

# `EditText`: `selectionchange` event

The **`selectionchange`** event fires after the cursor of the text field has moved or the selected range has changed.

## Syntax

```
field.addEventListener('selectionchange', (event) => { })
```

## Event object

[`Event`](../../../api/event.md). `type` is `'selectionchange'` and `target` is this text field. It cannot be canceled.

The event object does not carry the selection. Read the current selection from [`field.selection`](selection.md).

## When it fires

- After the cursor moved because the user typed or deleted.
- After the user moved the cursor or dragged the selected range.
- After code wrote `selection`.
- It does not fire on the spot of the change: listeners run only after the currently running code has finished. What you read in a listener is the selection at the time the listener runs.
- Listeners can be added while the view is free, and start receiving the event once it is in an activity.

## Examples

```js
const field = new EditText();
const status = new TextView();
field.addEventListener('selectionchange', () => {
  const { start, end } = field.selection;
  status.text = start === end ? 'Cursor after character ' + start : 'Selected ' + (end - start) + ' characters';
});
```

**Effect**: Once both views are in an activity, when the user moves the cursor or selects text, `status` shows the position of the cursor or how many characters are selected.

## Corresponding Android API

`TextView.onSelectionChanged(int, int)`. In Java, only a subclass that overrides this method can know the selection changed; here it is an event, so no subclass is needed.

## See also

- [`selection`](selection.md): read and write the selection
- [Build a text field](../../guides/text-input.md#the-cursor-and-selected-text)
