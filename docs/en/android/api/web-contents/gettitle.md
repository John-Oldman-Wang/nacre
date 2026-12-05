---
type: reference
native: "android.webkit.WebView#getTitle"
---

# `WebContents`: `getTitle()` method

The **`getTitle()`** method returns the title of the current web page, that is, the page's `<title>`.

## Syntax

```
getTitle()
```

### Parameters

None.

### Return value

A string.

- After loading finishes, it is the web page's title. If a script in the web page changed `document.title`, you read the changed value.
- It is `''` while the view is free or when there is no title.
- When the title changes, [`page-title-updated`](page-title-updated-event.md) is dispatched, and the event may arrive after `loadURL()` fulfills. To follow title changes, listen for this event.

### Exceptions

**`DOMException`**

The web page is already destroyed: `name` is `InvalidStateError`, `Failed to execute 'getTitle' on 'WebContents': the web contents is destroyed`.

## Examples

```js
/** @param {WebContents} contents */
async function titleOf(contents) {
  const html = '<!doctype html><title>A</title><body>A';
  await contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  console.log(contents.getTitle());
}
```

**Result**: The console prints `A`.

## Corresponding Android API

`WebView.getTitle()`. Java returns `null` when there is no title; here it is `''`. The shape follows Electron's `contents.getTitle()`.

## See also

- [`page-title-updated`](page-title-updated-event.md)
