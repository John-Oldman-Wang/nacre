---
type: reference
native: "android.text.InputFilter#filter"
---

# `BeforeInputEvent`: `start` property

The **`start`** property is the position in the content where the part this change will replace starts.

## Value

An integer, an index in UTF-16 code units, consistent with the indexes of a JS string. On events fired by the runtime it is 0 or greater.

- Read-only. Assigning to it throws `TypeError`.
- When typing at the cursor, it is the position of the cursor, equal to [`end`](end.md).
- When a range was selected and then deleted or typed over, it is the start of the selected range.
- When created with [`new`](constructor.md) and not given, it is `0`.

## Examples

```js
const field = new EditText();
field.addEventListener('beforeinput', (e) => {
  console.log('Changing from index ' + e.start);
});
```

**Effect**: Once the field is in an activity, typing the first character in an empty text field makes the console print `Changing from index 0`. Typing a second character prints `Changing from index 1`.

## Corresponding Android API

The `dstart` parameter of `InputFilter.filter()`.

## See also

- [`end`](end.md), [`data`](data.md)
- [`BeforeInputEvent`](../before-input-event.md)
