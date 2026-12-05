---
type: reference
---

# `WebView`: `webContents` property

The read-only **`webContents`** property is the web page inside this view, a [`WebContents`](../web-contents.md).

## Value

[`WebContents`](../web-contents.md).

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Every read returns the same object. It is created together with the `WebView` and can be read while the view is free.
- While the view is free, its actions such as loading and running scripts throw `InvalidStateError`; see [The web page exists once the view is in an activity](../web-view.md#the-web-page-exists-once-the-view-is-in-an-activity).
- After the web page is destroyed (by calling [`close()`](../web-contents/close.md), or because the activity was destroyed), you still read the same object, and its [`isDestroyed()`](../web-contents/isdestroyed.md) is `true`.

## Examples

```js
const web = new WebView();
const contents = web.webContents;
console.log(contents === web.webContents, contents instanceof WebContents);
```

**Result**: The console prints `true true`.

```js
const web = new WebView();
web.webContents.addEventListener('page-title-updated', (e) => {
  console.log('Title', e.title);
});
```

**Effect**: You can add the listener while the view is free. After the view is put in an activity and a page is loaded, the console prints a line each time the page's title changes.

## Corresponding Android API

In Java, loading, navigation, and callbacks are all on `android.webkit.WebView` itself. In JS the view is `WebView`, and the web page's actions and events are on `webContents`, following Electron's `view.webContents`.

## See also

- [`WebContents`](../web-contents.md)
- [Displaying web pages](../../guides/web-pages.md)
