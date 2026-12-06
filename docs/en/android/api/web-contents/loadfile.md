---
type: reference
native: "android.webkit.WebView#loadUrl"
---

# `WebContents`: `loadFile()` method

The **`loadFile()`** method makes the web page load a local web page file: one packaged into the app under the project's `assets/`, or one the app wrote to the phone itself. The returned `Promise` fulfills when loading finishes.

## Syntax

```
loadFile(filePath)
loadFile(filePath, { query, search, hash })
```

### Parameters

**`filePath`**

The path of the file, a string.

- A relative path starts from the project's `assets/`: `'web/help.html'` is `assets/web/help.html` in the project, and the address after loading is `file:///android_asset/app/web/help.html`.
- A path beginning with `/` is an absolute path on the phone, for example a file the app wrote under [`application.fileSystem.files`](../file-system/files.md); the address after loading is `file://` plus this path.

**`options`**

An object, optional. Passing `null` or `undefined` is the same as not passing it. A member whose value is `undefined` is treated as not written.

**`options.query`**

An object, the part of the address after `?`, written as key-value pairs: `{ topic: 'fees' }` gives `?topic=fees`.

**`options.search`**

A string, the part of the address after `?`, written directly: `'topic=fees'` or `'?topic=fees'`. When both it and `query` are given, `search` is used.

**`options.hash`**

A string, the part of the address after `#`: `'refund'` or `'#refund'`.

### Return value

`Promise<void>`, the same as for [`loadURL()`](loadurl.md): it fulfills when loading finishes; when the file doesn't exist it rejects with a `DOMException` whose `name` is `'NetworkError'`; when stopped, superseded, destroyed, or when the activity closes it rejects with `AbortError`. When the address differs from the current one only in the part after `#`, it fulfills as soon as the address is switched, and the web page doesn't reload.

### Exceptions

**`DOMException`**

`name` is `InvalidStateError`, thrown immediately without returning a `Promise`:

- The `WebView` hasn't been put in an activity yet: `Failed to execute 'loadFile': the view is not attached to an activity`.
- The web page is already destroyed: `Failed to execute 'loadFile' on 'WebContents': the web contents is destroyed`.
- The web page's process is gone: `Failed to execute 'loadFile' on 'WebContents': the web page's process is gone; create a new WebView`.

## Description

Files the web page references with relative paths load as usual: a stylesheet next to it, a script in a subdirectory, and an image in the parent directory all load. The `?` and `#` in the address can be read in the web page.

## Examples

### Loading a web page packaged into the app

```js
/** @param {WebContents} contents */
async function openHelp(contents) {
  await contents.loadFile('web/help.html', { query: { topic: 'fees' }, hash: 'refund' });
  console.log(contents.getURL());
}
```

**Result**: When the project has `assets/web/help.html`, the web page is displayed without going online. The console prints `file:///android_asset/app/web/help.html?topic=fees#refund`.

### Loading a web page the app wrote itself

```js
/** @param {WebContents} contents */
async function openNotice(contents) {
  const path = application.fileSystem.files + '/notice.html';
  await application.fileSystem.writeText(path, '<!doctype html><title>Notice</title><h3>Notice</h3>');
  await contents.loadFile(path);
  console.log(contents.getTitle());
}
```

**Result**: The web page shows "Notice", and the console prints `Notice`.

## Corresponding Android API

`WebView.loadUrl("file:///android_asset/…")` or `loadUrl("file://" + path)`. `options` follows Electron's `loadFile(filePath, { query, search, hash })`. The runtime turns on `WebSettings.setAllowFileAccess(true)`, so that files at absolute paths can load.

## See also

- [`loadURL()`](loadurl.md)
- [Loading web pages bundled in the app](../../guides/web-pages.md#loading-web-pages-bundled-in-the-app)
- [`FileSystem`](../file-system.md): the app writing files itself
