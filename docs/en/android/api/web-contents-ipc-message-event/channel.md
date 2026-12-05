---
type: reference
native: "androidx.webkit.WebMessageCompat#getData"
---

# `WebContentsIpcMessageEvent`: `channel` property

The **`channel`** property is the channel name the web page used when it sent the message.

## Value

A string, the first argument of the `ipcRenderer.send(channel, ...args)` call in the web page's preload script.

- Read-only. Assigning to it throws `TypeError`.
- It comes from the web page, so it is untrusted input: any script in the page can send messages, and the channel name can be any string. Handle each channel name separately and ignore the ones you don't recognize.
- When the event is created with [`new`](constructor.md) without it, it is `''`.

## Examples

```js
/** @param {WebContents} contents */
function route(contents) {
  contents.addEventListener('ipc-message', (e) => {
    switch (e.channel) {
      case 'close-page':
        console.log('The web page asks to close');
        break;
      case 'track':
        console.log('Web page report', JSON.stringify(e.args));
        break;
      default:
        console.warn('Unknown channel', e.channel);
    }
  });
}
```

**Effect**: messages from the web page are handled separately by channel name; for an unknown channel, only a warning is printed.

## Corresponding Android API

There is no directly corresponding member. A message sent by the web page arrives through `WebMessageListener.onPostMessage()` of AndroidX `webkit`, and `WebMessageCompat.getData()` is a piece of text, from which the runtime extracts the channel name.

## See also

- [`WebContentsIpcMessageEvent`](../web-contents-ipc-message-event.md)
- [`args`](args.md)
- [Checking every message on the app side](../../guides/web-page-messaging.md#checking-every-message-on-the-app-side)
