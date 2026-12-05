---
type: reference
native: "android.text.InputFilter#filter"
---

# `BeforeInputEvent`: `end` property

The **`end`** property is the position in the content where the part this change will replace ends. The part does not include this position.

## Value

An integer, an index in UTF-16 code units, consistent with the indexes of a JS string. On events fired by the runtime it is 0 or greater.

- Read-only. Assigning to it throws `TypeError`.
- When text is inserted at the cursor and nothing is replaced, it equals [`start`](start.md).
- When a range was selected and then deleted or typed over, it is the end of the selected range. `end - start` is the length being replaced.
- When created with [`new`](constructor.md) and not given, it is `0`.

## Examples

```js
const field = new EditText();
field.addEventListener('beforeinput', (e) => {
  if (e.end > e.start && e.data === '') {
    console.log('About to delete: ' + field.text.slice(e.start, e.end));
  }
});
```

**Effect**: Once the field is in an activity, when the user types `hello`, selects `el`, and presses the delete key, the console prints `About to delete: el`.

## Corresponding Android API

The `dend` parameter of `InputFilter.filter()`.

## See also

- [`start`](start.md), [`data`](data.md)
- [`BeforeInputEvent`](../before-input-event.md)
