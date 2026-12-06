---
type: reference
native: "android.webkit.WebView#loadUrl"
---

# `WebContents`: `loadURL()` method

The **`loadURL()`** method makes the web page load an address. The returned `Promise` fulfills when loading finishes.

## Syntax

```
loadURL(url)
```

### Parameters

**`url`**

The address to load, a string. It must include a scheme, such as `https:`, `http:`, `file:`, or `data:`. It is converted with `String()`.

To display a string of HTML, write it as a `data:` address: `'data:text/html;charset=utf-8,' + encodeURIComponent(html)`.

A cleartext `http://` address can be loaded only for hosts listed in `cleartextDomains` in `nacre.config.json`; see [Configuring the app](../../guides/project-config.md).

### Return value

`Promise<void>`.

| Case | Result |
| --- | --- |
| Loading finishes | Fulfills with the value `undefined`. By the time it fulfills, all the events of this load have been dispatched |
| The address differs from the current one only in the part after `#` (for example from `page.html` to `page.html#part`) | Fulfills as soon as the address in the web page is switched (`location.hash` is already the new value by then). The web page doesn't reload, its variables and state stay, and no loading events are dispatched |
| The server returns 404, 500, and so on | Fulfills. The error page loads as usual. The status code is on `httpResponseCode` of the [`did-navigate`](did-navigate-event.md) event |
| The address isn't a complete address (no scheme, empty string) | Rejects with a `TypeError`: `loadURL: the url is invalid`. No load is started |
| The web page's main document fails to load (host name can't be resolved, no network, can't connect) | Rejects with a `DOMException` whose `name` is `'NetworkError'` |
| Stopped by [`stop()`](stop.md) | Rejects with a `DOMException` whose `name` is `'AbortError'` |
| Superseded by another load (two `loadURL()` calls in a row) | The earlier one rejects with a `DOMException` whose `name` is `'AbortError'`; the later one fulfills as usual |
| Destroyed by [`close()`](close.md) midway through loading | Rejects with a `DOMException` whose `name` is `'AbortError'` |
| The activity was destroyed midway through loading | Rejects with a `DOMException` whose `name` is `'AbortError'` |
| The web page's process went away midway through loading | Rejects with a `DOMException` whose `name` is `'AbortError'`. **Not verified on a device** |

The `cause` of a `NetworkError` is an `Error` that carries the system's original values:

- `cause.name`: `'WebResourceError'`.
- `cause.code`: the system's error code, the same number as `errorCode` of [`did-fail-load`](did-fail-load-event.md), for example `-2` when the host name can't be resolved.
- `cause.message`: the description the system gives; only suitable for logging.

On failure, [`did-fail-load`](did-fail-load-event.md) is dispatched at the same time, carrying the same information as the rejected error.

It's fine not to handle this `Promise` and only listen for events: a failure doesn't produce an extra unhandled rejection.

### Exceptions

**`DOMException`**

`name` is `InvalidStateError`, thrown immediately without returning a `Promise`:

- The `WebView` hasn't been put in an activity yet: `Failed to execute 'loadURL': the view is not attached to an activity`.
- The web page is already destroyed: `Failed to execute 'loadURL' on 'WebContents': the web contents is destroyed`.
- The web page's process is gone: `Failed to execute 'loadURL' on 'WebContents': the web page's process is gone; create a new WebView`.

## Description

During loading, `did-start-loading`, `did-navigate`, `did-finish-load`, and `did-stop-loading` are dispatched in turn. [`isLoading()`](isloading.md) is `true` from `did-start-loading` on, and is still `false` during the short time after the call before the system starts loading.

A load started by the app calling `loadURL()` doesn't dispatch [`will-navigate`](will-navigate-event.md).

When a load fails, the web page stays on the previous page, [`getURL()`](geturl.md) is still the previous address, and no error page is shown.

## Examples

### Waiting for loading to finish

```js
application.addEventListener('activitycreate', async (e) => {
  const web = new WebView();
  e.activity.contentView = web;
  await web.webContents.loadURL('https://example.com/');
  console.log('Loaded', web.webContents.getURL());
});
```

**Result**: The console prints `Loaded https://example.com/`.

### Handling a load failure

```js
/** @param {WebContents} contents */
async function open(contents) {
  try {
    await contents.loadURL('https://no-such-host.invalid/');
  } catch (err) {
    const code = err.cause instanceof Error ? /** @type {any} */ (err.cause).code : null;
    console.log(err.name, code);
  }
}
```

**Result**

- Calling `open()` on a web page that has been put in an activity, the console prints `NetworkError -2`.
- The web page stays on the previous page.
- One `did-fail-load` is dispatched at the same time, with `errorCode` `-2` and `validatedURL` `https://no-such-host.invalid/`.

### Displaying a piece of HTML

```js
/** @param {WebContents} contents */
async function showHTML(contents) {
  const html = '<!doctype html><meta name="viewport" content="width=device-width">' +
    '<title>Terms</title><h3>Terms of service</h3><p>...</p>';
  await contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  console.log(contents.getTitle());
}
```

**Result**: The web page displays this HTML, and the console prints `Terms`.

## Corresponding Android API

`WebView.loadUrl(String)`. Java has no return value and the result is learned from `WebViewClient` callbacks; in JS it returns a `Promise`, and the callbacks become events on `webContents`.

## See also

- [`loadFile()`](loadfile.md): load a local web page file
- [`did-fail-load`](did-fail-load-event.md): the error code
- [Handling load failures](../../guides/web-pages.md#handling-load-failures)
