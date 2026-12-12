---
type: reference
native: "+[UIPasteboard pasteboardWithUniqueName]"
---

# `UIPasteboard.pasteboardWithUniqueName()` static method

The **`UIPasteboard.pasteboardWithUniqueName()`** static method creates one of the app's own clipboards, with a name chosen by the system that does not repeat an existing one.

## Syntax

```
UIPasteboard.pasteboardWithUniqueName()
```

### Parameters

None.

### Return value

A `UIPasteboard`: a new, empty clipboard. Read its name from [`name`](name.md). Each call gives a new clipboard with a different name.

### Exceptions

None.

## Description

- The new clipboard is empty: [`numberOfItems`](numberofitems.md) is 0.
- It is the same as one created with [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md): it does not touch the system clipboard, reading it does not show a system prompt, and it stays after the app quits. When you are done with it, remove it with [`UIPasteboard.removePasteboardWithName()`](removepasteboardwithname.md); otherwise it stays.
- To find it again on the next launch, save its [`name`](name.md), then get it with [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md).

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
console.log(scratch.name.length > 0, scratch.numberOfItems);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `true 0`. The last line removes it.

## Corresponding iOS API

`+[UIPasteboard pasteboardWithUniqueName]`.

## See also

- [`UIPasteboard.pasteboardWithName()`](pasteboardwithname.md)
- [`UIPasteboard.removePasteboardWithName()`](removepasteboardwithname.md)
