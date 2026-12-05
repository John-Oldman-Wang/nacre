---
type: reference
---

# `WebContentsPreloadErrorEvent`: `preloadPath` property

The **`preloadPath`** property is the path of the preload script that failed.

## Value

A string, exactly the path written in `webPreferences.preload` when the `WebView` was created, given as is, without being completed.

- Read-only. Assigning to it throws `TypeError`.
- If `'web/preload.js'` was written, it is `'web/preload.js'`; if an absolute path was written, it is that absolute path.
- When the event is created with [`new`](constructor.md) without it, it is `''`.

## Examples

```js
const web = new WebView({ webPreferences: { preload: 'web/preload.js' } });
web.webContents.addEventListener('preload-error', (e) => {
  console.error('Preload script failed', e.preloadPath, e.error.message);
});
```

**Effect**: when `assets/web/preload.js` in the project throws an exception as it runs, the console prints `Preload script failed web/preload.js` and the description of the exception.

## Corresponding Android API

There is no corresponding Android API.

## See also

- [`WebContentsPreloadErrorEvent`](../web-contents-preload-error-event.md)
- [`WebView()` constructor](../web-view/constructor.md): `webPreferences.preload`
