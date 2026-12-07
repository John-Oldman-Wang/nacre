---
type: reference
native: "android.content.Context#getSystemService"
---

# `Application`: `clipboardManager` property

The read-only **`clipboardManager`** property is the app's [`ClipboardManager`](../clipboard-manager.md): reading and writing the system clipboard, and the event for when the clipboard changes.

## Value

A `ClipboardManager`.

- Readable: yes. Every read returns the same object; `application.clipboardManager === application.clipboardManager` is `true`.
- Writable: no.
- It can be read at the top level of `main.js`, with no need to wait for an activity.

## Examples

```js
const cm = application.clipboardManager;
console.log(cm instanceof ClipboardManager, cm === application.clipboardManager);
```

**Result**: The console prints `true true`.

## Corresponding Android API

`Context.getSystemService(ClipboardManager.class)`.

## See also

- [`ClipboardManager`](../clipboard-manager.md)
