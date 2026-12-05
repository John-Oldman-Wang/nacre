---
type: reference
native: "android.webkit.WebView#getUrl"
---

# `WebContents`: `getURL()` method

The **`getURL()`** method returns the address of the current web page.

## Syntax

```
getURL()
```

### Parameters

None.

### Return value

A string.

- After loading finishes, it is the address that was loaded. A `data:` address is returned as is; a project file loaded by [`loadFile()`](loadfile.md) has an address beginning with `file:///android_asset/app/`.
- When only the part after `#` changed, it carries the new `#`.
- When a load fails, it is still the address of the previous page.
- It is `''` while the view is free or before anything has been loaded.

### Exceptions

**`DOMException`**

The web page is already destroyed: `name` is `InvalidStateError`, `Failed to execute 'getURL' on 'WebContents': the web contents is destroyed`.

## Examples

```js
/** @param {WebContents} contents */
async function where(contents) {
  await contents.loadFile('web/help.html');
  console.log(contents.getURL());
}
```

**Result**: When the project has `assets/web/help.html`, the console prints `file:///android_asset/app/web/help.html`.

```js
const web = new WebView();
console.log(web.webContents.getURL() === '');
```

**Result**: The console prints `true`: the view hasn't been put in an activity yet.

## Corresponding Android API

`WebView.getUrl()`. Java returns `null` when there is no address; here it is `''`. The shape follows Electron's `contents.getURL()`.

## See also

- [`did-navigate`](did-navigate-event.md): dispatched when the address changes
- [`getTitle()`](gettitle.md)
