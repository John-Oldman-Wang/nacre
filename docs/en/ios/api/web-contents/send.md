---
type: reference
native: "-[WKWebView evaluateJavaScript:completionHandler:]"
---

# `WebContents`: `send()` method

The **`send()`** method sends a message to the web page's preload script. The preload script receives it with [`ipcRenderer.on()`](../ipc-renderer/on.md).

## Syntax

```
send(channel, ...args)
```

### Parameters

**`channel`**

The channel name, a string. Non-strings are converted with `String()`.

**`args`**

Any number of arguments. Each one can only be `null`, a string, a finite number, a boolean, an array, or a plain object, nested in any way. An object property whose value is `undefined` is treated as absent; when an argument or an array element is `undefined`, the page receives `null`.

### Return value

None (`undefined`). The app isn't told whether the page received it.

### Exceptions

**`TypeError`**

The page has been destroyed: `Object has been destroyed`.

**A [`DOMException`](../dom-exception.md) whose `name` is `'DataCloneError'`**

The arguments contain a value that can't be sent: a function, a Symbol, a BigInt, `NaN`, `Infinity`, an object that is not a plain object such as a `Date` or a `Map`, an object with a `toJSON` method (the method is a function member), a self-referencing structure, or a string containing an unpaired surrogate. The message says which argument and where in it:

- `send: argument 1: function cannot be sent; only null, strings, finite numbers, booleans, arrays and plain objects of those`
- `send: argument 2: only plain objects can be sent, got Date`

## Description

When the page hasn't loaded yet, has no preload script, or the preload script isn't listening on this channel, nobody receives the message; it is dropped without an error. So send it after [`did-finish-load`](did-finish-load-event.md).

## Examples

On the app side:

```js
const web = new WebView({ webPreferences: { preload: 'JS/web/preload.js' } });
web.webContents.addEventListener('did-finish-load', () => {
  web.webContents.send('theme', 'dark');
});
web.webContents.loadURL('https://my.app/');
```

In the preload script `JS/web/preload.js`:

```javascript
ipcRenderer.on('theme', (event, name) => {
  document.documentElement.dataset.theme = name;
});
```

**Effect**: After the page finishes loading, `<html>` gets `data-theme="dark"`.

## Differences from Electron

Same as Electron's `contents.send(channel, ...args)`. Electron sends with structured clone and can send `Date`, `Map`, `Set`, and binary data; here only the plain data listed above can be sent, and those values throw `DataCloneError` immediately.

The native iOS equivalent is calling a function in the page with `evaluateJavaScript:`, which the runtime does for you.

## See also

- [`ipcRenderer.on()`](../ipc-renderer/on.md): how the preload script side receives it
- [The app notifying the page](../../guides/web-page-messaging.md#having-the-app-notify-the-page)
