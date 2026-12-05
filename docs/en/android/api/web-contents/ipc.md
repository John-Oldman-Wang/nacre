---
type: reference
native: "androidx.webkit.WebViewCompat#addWebMessageListener"
---

# `WebContents`: `ipc` property

The read-only **`ipc`** property is used to answer requests that the web page's preload script sends with `ipcRenderer.invoke()`. It has two methods, `handle()` and `removeHandler()`.

## Value

An object with the two methods below.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Each read returns the same object. Handlers can be registered while the view is free, and start receiving requests once it is put in an activity.
- It handles only requests and replies. One-way messages the web page sends with `ipcRenderer.send()` don't go through it; receive them in the [`ipc-message`](ipc-message-event.md) event.

## `ipc.handle()`

Registers a handler for a channel. It is called when the web page does `ipcRenderer.invoke(channel, ...args)`, and its return value is handed back to the web page.

### Syntax

```
ipc.handle(channel, listener)
```

### Parameters

**`channel`**

The channel name, a string. It is converted with `String()`.

**`listener`**

The handler, which receives `(event, ...args)`:

- `event.sender`: the web page that sent the request, which is this `WebContents`.
- `...args`: the arguments after `channel` in the web page's `invoke()`, passed as JSON; see [How values are passed](../web-contents.md#how-values-are-passed) for the rules. The arguments come from the web page and are untrusted input.

The handler can be asynchronous. The `Promise` on the web page side is decided by its result:

| Handler | On the web page side |
| --- | --- |
| Returns a value, or returns a `Promise` that fulfills with a value | Fulfills with this value (passed as JSON) |
| Returns nothing | Fulfills with `undefined` |
| Throws an exception, or returns a `Promise` that is rejected | Rejects with an `Error` whose `message` is `Error invoking remote method 'ask': Error: on purpose`: the channel name, plus this side's error converted to a string |
| The return value contains a function | Rejects with an `Error` whose `message` is `Error invoking remote method 'ask': TypeError: ipc.handle: functions cannot be sent` |

When the web page `invoke()`s a channel with no registered handler, the web page side rejects with an `Error`: `Error invoking remote method 'nobody': Error: No handler registered for 'nobody'`.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

`listener` isn't a function: `handle: the listener must be a function, got 5`, ending with the value that was passed in.

**`Error`**

The channel already has a handler: `Attempted to register a second handler for 'ask'`. To replace a handler, call `removeHandler()` first.

## `ipc.removeHandler()`

Removes the handler of a channel. After that, when the web page `invoke()`s this channel, it is treated as having no handler registered.

### Syntax

```
ipc.removeHandler(channel)
```

### Parameters

**`channel`**

The channel name, a string. It is converted with `String()`.

### Return value

None (`undefined`).

### Exceptions

None. When the channel has no handler, it does nothing.

## Examples

On the app side:

```js
/** @param {WebContents} contents */
function serveUser(contents) {
  contents.ipc.handle('get-user', async (event, id) => {
    if (typeof id !== 'number') throw new Error('bad id');
    return { id, name: 'Alice' };
  });
}
```

In the preload script:

```javascript
contextBridge.exposeInMainWorld('app', {
  getUser: (id) => ipcRenderer.invoke('get-user', id),
});
```

In the web page:

```javascript
const user = await app.getUser(7);
```

**Effect**

- `user` in the web page is `{ id: 7, name: 'Alice' }`.
- When the web page passes an `id` that isn't a number, the `Promise` on the web page side is rejected, and `message` is `Error invoking remote method 'get-user': Error: bad id`.

## Corresponding Android API

AndroidX `webkit`'s `WebViewCompat.addWebMessageListener()`: requests from the web page come in through `WebMessageListener.onPostMessage()`, and replies are sent back with `JavaScriptReplyProxy.postMessage()`. In JS you only register handlers; the runtime pairs requests with replies. The shape follows Electron's `contents.ipc.handle()`.

## See also

- [Preload scripts](../web-view.md#preload-scripts): `ipcRenderer.invoke()` on the web page side
- [Letting the web page ask the app for a result](../../guides/web-page-messaging.md#letting-a-page-ask-the-app-for-a-result)
- [`ipc-message`](ipc-message-event.md): one-way messages from the web page
