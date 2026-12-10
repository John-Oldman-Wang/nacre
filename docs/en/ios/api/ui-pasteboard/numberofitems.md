---
type: reference
native: UIPasteboard.numberOfItems
---

# `UIPasteboard`: `numberOfItems` property

The **`numberOfItems`** property is the number of items on the clipboard. It only queries; it does not fetch the content and does not show a system prompt.

## Value

An integer, counting items.

- Read-only; assigning to it throws `TypeError`.
- An empty clipboard has 0.
- An item is one thing the user copied, and an item can have several representations; see [Items and types](../ui-pasteboard.md#items-and-types). When writing [`strings`](strings.md), [`URLs`](urls.md), [`images`](images.md), or [`colors`](colors.md), each element is one item; when writing [`items`](items.md), each element of the array is one item.
- Item indexes run from 0 to `numberOfItems - 1`. Methods that look items up by index throw `RangeError` for an index outside this range.
- When this app itself changes the content, the [`change`](change-event.md) event fires. There is no event when another app changes the content; see [`changeCount`](changecount.md).

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.strings = ['alpha', 'beta'];
console.log(scratch.numberOfItems);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `2`.

## Corresponding iOS API

`UIPasteboard.numberOfItems`.

## See also

- [`items`](items.md)
- [`pasteboardTypesForItemSet()`](pasteboardtypesforitemset.md): which representations each item has
