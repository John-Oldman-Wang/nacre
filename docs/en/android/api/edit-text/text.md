---
type: reference
native: "android.widget.EditText#setText"
---

# `EditText`: `text` property

The **`text`** property is the content of the text field. The user changes it by typing and deleting, and code can also write it.

## Value

A string.

- Readable: yes. When the text field is in an activity, reading returns the content currently on the screen. After it is removed from the activity, reading returns the content at the moment it was removed, and that content is still there when it is put back into an activity.
- Writable: yes. It can be written while the view is free.
- Default: `''` (the empty string).
- Writing from code does not fire [`beforeinput`](beforeinput-event.md) or [`input`](input-event.md). These two events fire only when the user changes the content.
- After writing, the cursor goes back to the start: [`selection`](selection.md) becomes `{ start: 0, end: 0 }`. This is the same when writing while the view is free. To put the cursor at the end, write `selection` next; see the example below.
- Content written from code is not limited by [`maxLength`](maxlength.md) and is not truncated.
- Content written from code is not limited by [`inputType`](inputtype.md): when `inputType` is `'number'`, writing `'a1b2'` makes the content `'a1b2'`.
- [`hint`](hint.md) is not content: while the hint is showing, `text` reads `''`.
- `input` fires when the user changes the content. Writing from code does not fire an event.

### Invalid values

No error is thrown. The value is converted to a string with `String()`: `field.text = 5` reads back `'5'`. `null` and `undefined` become the empty string.

## Examples

### Write the content and put the cursor at the end

```js
const field = new EditText();
field.text = 'Alice';
field.selection = { start: field.text.length, end: field.text.length };
console.log(field.text, field.selection.start);
```

**Result**: The console prints `Alice 5`. Once the field is in an activity and has focus, characters the user types next are added after "Alice".

### Content written from code is not truncated

```js
const field = new EditText();
field.maxLength = 2;
field.text = 'abcdef';
console.log(field.text);
```

**Result**: The console prints `abcdef`. `maxLength` limits only the user's input.

## Corresponding Android API

`EditText.setText(CharSequence)` and `getText()`. Java's `getText()` returns an `Editable`; here it is a string. In Java the cursor is also at the start after `setText()`. When content is written from code, Java's `TextWatcher` and `InputFilter` are called; here `beforeinput` and `input` do not fire.

## See also

- [`selection`](selection.md): the position of the cursor and the selected range
- [`input`](input-event.md): the user changed the content
- [`text` of `TextView`](../text-view/text.md)
- [Build a text field](../../guides/text-input.md#read-and-write-the-content)
