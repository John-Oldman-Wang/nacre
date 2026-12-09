---
type: reference
native: "android.widget.Toast#setText"
---

# `Toast`: `text` property

The **`text`** property is the text the toast shows.

## Value

A string.

- Readable: yes. What you read back is the value you wrote (after conversion).
- Writable: yes. It can be written at any time.
- Default: none; it is required by the constructor.
- A written value is converted with `String()`: `5` gives `'5'`; `null` and `undefined` give an empty string `''`. So writing it never fails.
- It is handed to the system when [`show()`](show.md) is called. Changing it while the toast is showing doesn't change the one showing; the next `show()` uses the new text.

## Examples

```js
const status = new Toast({ text: 'Uploading' });
// @ts-expect-error text is a string in the types; the runtime converts it anyway
status.text = 3;
console.log(status.text, typeof status.text);
```

**Result**: The console prints `3 string`.

```js
const step = new Toast({ text: 'Step one' });
step.addEventListener('close', () => {
  step.text = 'Step two';
  step.show();
}, { once: true });
step.show();
```

**Effect**: "Step one" shows first, and after it goes away "Step two" shows.

## Corresponding Android API

`Toast.setText(CharSequence)`. A Java text toast has no method to read the text back; in JS `text` is readable.

## See also

- [`duration`](duration.md): how long it shows
- [`show()`](show.md): hand it to the system to show
