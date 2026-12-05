---
type: reference
native: "androidx.webkit.WebViewCompat.WebMessageListener#onPostMessage"
---

# `WebContents`: `ipc-message` event

The **`ipc-message`** event is dispatched when the web page's preload script calls `ipcRenderer.send(channel, ...args)`.

## Syntax

```
contents.addEventListener('ipc-message', (event) => {})
```

## Event object

[`WebContentsIpcMessageEvent`](../web-contents-ipc-message-event.md), which has two fields besides `type` and `target`:

| Field | Type | Meaning |
| --- | --- | --- |
| [`channel`](../web-contents-ipc-message-event/channel.md) | string | The channel name |
| [`args`](../web-contents-ipc-message-event/args.md) | array | The arguments after the channel name, passed as JSON |

It can't be canceled.

## When it is dispatched

- Only when a [preload script](../web-view.md#preload-scripts) was configured when the `WebView` was created does the web page have `ipcRenderer` and does this event get dispatched.
- It is dispatched once for each message the web page sends.
- Only messages from the main document are accepted. Messages from an `<iframe>` are dropped.

Any script in the web page can send this kind of message, not only the preload script. The channel name and the arguments are untrusted input; check them before using them.

## Examples

```js
/** @param {WebContents} contents */
function onShare(contents) {
  contents.addEventListener('ipc-message', (e) => {
    if (!contents.getURL().startsWith('https://my.app/')) return;
    if (e.channel !== 'share') return;
    const id = e.args[0];
    if (typeof id !== 'number' || !Number.isInteger(id) || id <= 0) return;
    console.log('The web page wants to share', id);
  });
}
```

In the preload script:

```javascript
contextBridge.exposeInMainWorld('app', {
  share: (id) => ipcRenderer.send('share', id),
});
```

**Effect**: When the web page is under `https://my.app/` and calls `app.share(42)`, the app's console prints `The web page wants to share 42`. Messages from other sites, and messages whose argument isn't a positive integer, are ignored.

## Corresponding Android API

AndroidX `webkit`'s `WebViewCompat.WebMessageListener.onPostMessage()`, accepting only those where `isMainFrame` is `true`. The event name follows Electron's `ipc-message`.

## See also

- [`WebContentsIpcMessageEvent`](../web-contents-ipc-message-event.md)
- [`send()`](send.md): the other direction, from the app to the web page
- [Checking every message on the app side](../../guides/web-page-messaging.md#checking-every-message-on-the-app-side)
