---
type: reference
native: "android.webkit.WebView#stopLoading"
---

# `WebContents`: `close()` method

The **`close()`** method destroys this web page: it stops loading, switches to a blank page, and clears the back and forward history. After that the web page can't be used again.

## Syntax

```
close()
```

### Parameters

None.

### Return value

None (`undefined`).

- Right after the call, [`isDestroyed()`](isdestroyed.md) is `true`.
- [`destroyed`](destroyed-event.md) is dispatched once afterward, on the turn after `close()` returns.
- For a [`loadURL()`](loadurl.md), [`loadFile()`](loadfile.md), or [`executeJavaScript()`](executejavascript.md) that hasn't finished, the `Promise` rejects with a `DOMException` whose `name` is `'AbortError'`.
- Apart from `isDestroyed()`, `isCrashed()`, and `close()`, the web page's methods throw `InvalidStateError` immediately: `Failed to execute 'getURL' on 'WebContents': the web contents is destroyed`, where the quoted part is the method name.
- The `WebView` itself stays where it was in the view tree; it is just empty.
- Calling it again after the page is destroyed does nothing and doesn't dispatch `destroyed` again.
- It can be called while the view is free.

Destruction can't be undone. To show a web page again, create a new `WebView`.

### Exceptions

None.

## Examples

```js
/** @param {WebView} web */
function dispose(web) {
  const contents = web.webContents;
  contents.addEventListener('destroyed', () => console.log('destroyed'));
  contents.close();
  console.log(contents.isDestroyed());
  const parent = web.parent;
  if (parent instanceof ViewGroup) parent.removeView(web);
}
```

**Result**: The console prints `true` first, then `destroyed`. The web page disappears from the screen, and `web` is removed from its parent view.

## Corresponding Android API

Java has no single method for this. The runtime calls `WebView.stopLoading()`, `loadUrl("about:blank")`, and `clearHistory()` in turn. When the activity is destroyed, the runtime takes the web page off the tree and calls `WebView.destroy()`. The shape follows Electron's `contents.close()`.

## See also

- [`destroyed`](destroyed-event.md)
- [After destruction](../web-contents.md#after-destruction)
