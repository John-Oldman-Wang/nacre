---
type: reference
native: "android.widget.EditText#setSelection"
---

# `EditText`: `selection` property

The **`selection`** property is the selected range in the text field. When no text is selected, it represents the position of the cursor.

## Value

A frozen object `{ start, end }`:

| Field | Meaning |
| --- | --- |
| `start` | Where the selected range starts |
| `end` | Where the selected range ends, not including this position |

- Both fields are indexes in UTF-16 code units, consistent with the indexes of a JS string: `field.text.slice(start, end)` is the selected text.
- When `start` equals `end`, no text is selected and there is only a cursor, which is in front of the character at index `start`.
- Readable: yes. The object you read is frozen, so you cannot change its fields; to change the selection, write a new object. When the text field is in an activity, reading returns the selection currently on the screen. After it is removed from the activity, reading returns the selection at the moment it was removed.
- Writable: yes. It can be written while the view is free, and takes effect as written once the view is in an activity.
- Default: `{ start: 0, end: 0 }`.
- When writing, any part of `start` and `end` beyond the content length is changed to the content length: with content `'hello'`, writing `{ start: 3, end: 99 }` reads back `{ start: 3, end: 5 }`.
- Both fields are converted as integers: `'1'` becomes 1 and `4.7` becomes 4.
- After writing [`text`](text.md), the selection goes back to `{ start: 0, end: 0 }`.
- [`selectionchange`](selectionchange-event.md) fires when the selection changes: when the user types or moves the cursor, and also when code writes `selection`.

### Invalid values

In the following cases an exception is thrown and the selection keeps its previous value:

- Not an object (a number, a string, `null`): `TypeError` is thrown, for example `selection: expected an object like { start, end }, got 3`.
- `start` or `end` is missing: `TypeError` is thrown: `selection: start and end are both required`.
- `start` or `end` cannot be converted to a finite number: `TypeError` is thrown, for example `selection.start: expected a finite number, got "abc"`.
- Either is negative: `RangeError` is thrown, for example `selection: -1, 2 has a negative index`.
- `start` is greater than `end`: `RangeError` is thrown, for example `selection: start 3 is after end 1`.

## Examples

### Read the selected text

```js
const field = new EditText();
field.text = 'hello world';
field.selection = { start: 0, end: 5 };
const { start, end } = field.selection;
console.log(field.text.slice(start, end));
```

**Result**: The console prints `hello`.

### Put the cursor at the end

```js
const field = new EditText();
field.text = '138';
const length = field.text.length;
field.selection = { start: length, end: length };
console.log(field.selection.start, field.selection.end);
```

**Result**: The console prints `3 3`. Once the field is in an activity and has focus, characters the user types next are added at the end.

## Corresponding Android API

`EditText.setSelection(int, int)`, `getSelectionStart()`, and `getSelectionEnd()`, combined here into one property. When an index is beyond the content length, Java throws an exception; here it is changed to the content length.

## See also

- [`selectionchange`](selectionchange-event.md): the selection changed
- [`text`](text.md): after writing the content the cursor goes back to the start
- [Build a text field](../../guides/text-input.md#the-cursor-and-selected-text)
