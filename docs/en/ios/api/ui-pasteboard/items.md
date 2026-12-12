---
type: reference
native: UIPasteboard.items
---

# `UIPasteboard`: `items` property

The **`items`** property is all the content on the clipboard: one object per item, whose keys are type identifiers and whose values are the content of each representation. Reading it fetches the content; writing it replaces the content.

## Value

An array of objects. For how items, types, and values correspond, see [Items and types](../ui-pasteboard.md#items-and-types) and [How values map](../ui-pasteboard.md#how-values-map).

- Readable and writable.
- Reading: each element of the array is one item, in item order. When the clipboard is empty, it is the empty array `[]`. Every read gives new objects; changing them does not affect the clipboard.
- Values read: text is a string, a number is a number, a boolean is a boolean, a date is a `Date`, binary data is a `Blob`, a URL is a `URL` object, an image is a `UIImage`, a color is a `UIColor`, formatted text is an `NSAttributedString`, and arrays and dictionaries are arrays and plain objects. Which of these a representation reads as depends on the data the system stored: for example, an image put under `'public.png'` may read back as a `UIImage`, or as the PNG's bytes (a `Blob`).
- A value read that has no counterpart in JS (put there by another app) is left out, and a warning is printed to the console.
- Writing an array: replaces all the existing content of the clipboard. It is the same as [`setItems()`](setitems.md) without options.
- When writing, a key can be `'automatic'`: the system decides from the value which representations to put. This key is not there when reading back.
- A key whose value is `undefined` is treated as not written. Writing the empty array `[]` clears the clipboard.

> **Note:** When the content comes from another app, reading `items` shows a system prompt, and the line does not return until the user responds. See [The system prompt when reading](../ui-pasteboard.md#the-system-prompt-when-reading). To know only how many items there are and which representations they have, read [`numberOfItems`](numberofitems.md) and use [`pasteboardTypesForItemSet()`](pasteboardtypesforitemset.md).

### Invalid values

An invalid write throws, and the clipboard does not change.

- Writing something that is not an array: `TypeError: items must be an array of objects whose keys are types, got …`.
- An item that is not an object: `TypeError: items[0] must be an object whose keys are types, got "x"`.
- A type that is an empty string: `TypeError: items[0]: a type cannot be an empty string`.
- A value the clipboard cannot hold (`null`, a function, a `Symbol`, `NaN`, `Infinity`, an object that is not a plain object such as a `Map`, a structure with a cycle, a string with a lone surrogate), or a `URL`, `UIImage`, `UIColor`, or `NSAttributedString` placed inside an array or dictionary: `DataCloneError`, and the message names the position, for example `items[1]["com.example.x"].a[1]: function cannot be put on the pasteboard; a pasteboard holds strings, finite numbers, booleans, Dates, Blobs, and arrays and plain objects of those`.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.items = [
  { 'public.utf8-plain-text': 'hello', 'public.html': '<b>hello</b>' },
  { 'com.example.order': { id: 42, paid: true, at: new Date(1700000000000) } },
];
const items = scratch.items;
console.log(items.length, items[0]['public.html']);
const order = /** @type {{ id: number, at: Date }} */ (items[1]['com.example.order']);
console.log(order.id, order.at instanceof Date);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: First prints `2 <b>hello</b>`, then prints `42 true`.

## Corresponding iOS API

`UIPasteboard.items`. In ObjC an item is an `NSDictionary<NSString *, id>`; for how values correspond, see [How values map](../ui-pasteboard.md#how-values-map). The `'automatic'` key is `UIPasteboardTypeAutomatic`.

## See also

- [`setItems()`](setitems.md): set an expiration time or keep the content on this device when writing
- [`addItems()`](additems.md): add items at the end
- [Offer one thing in several representations](../../guides/clipboard.md#offer-one-thing-in-several-representations)
