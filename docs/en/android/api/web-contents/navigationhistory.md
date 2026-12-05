---
type: reference
native: "android.webkit.WebView#goBack"
---

# `WebContents`: `navigationHistory` property

The read-only **`navigationHistory`** property is the back and forward of this web page. It has four methods: `canGoBack()`, `canGoForward()`, `goBack()`, and `goForward()`.

## Value

An object with the four methods below.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Each read returns the same object.

The back and forward records live in the web page: an entry is added when the user taps a link in the web page or the app calls [`loadURL()`](loadurl.md).

## `navigationHistory.canGoBack()`

### Syntax

```
navigationHistory.canGoBack()
```

### Return value

A boolean. It is `true` when there is a previous web page to go back to. It is `false` while the view is free.

### Exceptions

**`DOMException`**

The web page is already destroyed: `name` is `InvalidStateError`, `Failed to execute 'canGoBack' on 'WebContents': the web contents is destroyed`.

## `navigationHistory.canGoForward()`

### Syntax

```
navigationHistory.canGoForward()
```

### Return value

A boolean. It is `true` after going back, when there is a next web page to return to. It is `false` while the view is free.

### Exceptions

**`DOMException`**

The web page is already destroyed: `name` is `InvalidStateError`, `Failed to execute 'canGoForward' on 'WebContents': the web contents is destroyed`.

## `navigationHistory.goBack()`

Goes back to the previous web page. A round of loading events is dispatched, but not `will-navigate`. When it can't go back, it does nothing and doesn't report an error.

### Syntax

```
navigationHistory.goBack()
```

### Return value

None (`undefined`). To know when the page you went back to has finished loading, listen for [`did-stop-loading`](did-stop-loading-event.md).

### Exceptions

**`DOMException`**

`name` is `InvalidStateError`:

- The `WebView` hasn't been put in an activity yet: `Failed to execute 'goBack': the view is not attached to an activity`.
- The web page is already destroyed: `Failed to execute 'goBack' on 'WebContents': the web contents is destroyed`.
- The web page's process is gone: `Failed to execute 'goBack' on 'WebContents': the web page's process is gone; create a new WebView`.

## `navigationHistory.goForward()`

Returns to the web page you were on before going back. A round of loading events is dispatched, but not `will-navigate`. When it can't go forward, it does nothing and doesn't report an error.

### Syntax

```
navigationHistory.goForward()
```

### Return value

None (`undefined`).

### Exceptions

The same as `goBack()`, with `goForward` as the method name in the quotes.

## Examples

### Going back to the previous web page

```js
/** @param {string} title */
const page = (title) => 'data:text/html;charset=utf-8,' + encodeURIComponent('<title>' + title + '</title>');

/** @param {WebContents} contents */
async function visitTwo(contents) {
  await contents.loadURL(page('first'));
  await contents.loadURL(page('second'));
  const history = contents.navigationHistory;
  console.log(history.canGoBack(), history.canGoForward());
  history.goBack();
}
```

**Result**: The console prints `true false`. After that the web page goes back to `first`, `canGoBack()` becomes `false`, and `canGoForward()` becomes `true`.

### Making the back key go back in the web page

```js
/** @param {Activity} activity @param {WebContents} contents */
function backInPage(activity, contents) {
  activity.handlesBack = true;
  activity.addEventListener('back', () => {
    if (contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack();
  });
}
```

**Effect**: When the user presses the back key or makes the back gesture, the web page goes back if it can. For how to write the back key handling, see [Handling the back key and back gesture](../../guides/back.md). **Not verified on a device.**

## Corresponding Android API

`WebView.canGoBack()`, `canGoForward()`, `goBack()`, `goForward()`. The shape follows Electron's `contents.navigationHistory`.

## See also

- [Back, forward, and reload](../../guides/web-pages.md#going-back-forward-and-refreshing)
- [`reload()`](reload.md)
