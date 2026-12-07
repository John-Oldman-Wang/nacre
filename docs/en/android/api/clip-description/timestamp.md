---
type: reference
native: "android.content.ClipDescription#getTimestamp"
---

# `ClipDescription`: `timestamp` property

The read-only **`timestamp`** property is the moment this content was put on the clipboard.

## Value

A number in milliseconds since January 1, 1970 (UTC), the same kind of time as `Date.now()`; or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- For one created with [`new ClipData()`](../clip-data/constructor.md), which hasn't been on the clipboard, it is `null`.
- For one read from the clipboard: it is the moment it was put there, and `new Date(timestamp)` is that time. It is within 5 seconds of `Date.now()` at the moment it was put there.

## Examples

### Don't autofill content copied more than a minute ago

```js
const d = application.clipboardManager.primaryClipDescription;
const fresh = d !== null && d.timestamp !== null && Date.now() - d.timestamp < 60 * 1000;
console.log(fresh ? 'Copied within a minute' : 'None or too old');
```

**Result**: Prints `Copied within a minute` when the content on the clipboard was put there within the last minute, otherwise `None or too old`.

## Corresponding Android API

`ClipDescription.getTimestamp()`. Java gives 0 when it hasn't been on the clipboard; here it is `null`.

## See also

- [`ClipboardManager.primaryClipDescription`](../clipboard-manager/primaryclipdescription.md)
