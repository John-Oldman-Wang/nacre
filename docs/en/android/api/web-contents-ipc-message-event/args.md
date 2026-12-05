---
type: reference
native: "androidx.webkit.WebMessageCompat#getData"
---

# `WebContentsIpcMessageEvent`: `args` property

The **`args`** property is the arguments that follow the channel name when the web page sent the message.

## Value

An array.

- Read-only: you can't assign to `args`, and assigning throws `TypeError`. The array itself isn't frozen.
- When the web page runs `ipcRenderer.send('say', 'hi', { at: 1 })`, it is `['hi', { at: 1 }]`. When no arguments were given, it is an empty array.
- The arguments are passed from the web page as JSON; for the rules, see [How values are passed](../web-contents.md#how-values-are-passed).
- They come from the web page, so they are untrusted input. Check the count and the types before using them.
- When the event is created with [`new`](constructor.md) without it, it is an empty array.

## Examples

```js
/** @param {WebContents} contents */
function onTrack(contents) {
  contents.addEventListener('ipc-message', (e) => {
    if (e.channel !== 'track') return;
    const [name, value] = e.args;
    if (typeof name !== 'string' || typeof value !== 'number') return;
    console.log('Reported', name, value);
  });
}
```

**Effect**: when the web page runs `ipcRenderer.send('track', 'scroll', 3)`, the console prints `Reported scroll 3`. When the types of the arguments are wrong, nothing happens.

## Corresponding Android API

There is no directly corresponding member. `WebMessageCompat.getData()` is a piece of text, which the runtime parses as JSON to extract the arguments.

## See also

- [`WebContentsIpcMessageEvent`](../web-contents-ipc-message-event.md)
- [`channel`](channel.md)
- [`send()`](../web-contents/send.md): the app sending to the web page
