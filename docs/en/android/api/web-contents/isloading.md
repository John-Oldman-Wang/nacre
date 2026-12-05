---
type: reference
---

# `WebContents`: `isLoading()` method

The **`isLoading()`** method returns whether the web page is currently loading.

## Syntax

```
isLoading()
```

### Parameters

None.

### Return value

A boolean.

- It is `true` from [`did-start-loading`](did-start-loading-event.md) to [`did-stop-loading`](did-stop-loading-event.md), and `false` at all other times.
- After `loadURL()` is called, it is still `false` during the short time before the system actually starts loading. To wait for a load to finish, use the `Promise` returned by `loadURL()` rather than polling this.
- A load that only changes the part after `#` doesn't count as loading, and it stays `false`.
- It is `false` while the view is free.

### Exceptions

**`DOMException`**

The web page is already destroyed: `name` is `InvalidStateError`, `Failed to execute 'isLoading' on 'WebContents': the web contents is destroyed`.

## Examples

```js
/** @param {WebContents} contents @param {View} spinner */
function showSpinner(contents, spinner) {
  contents.addEventListener('did-start-loading', () => { spinner.visibility = 'visible'; });
  contents.addEventListener('did-stop-loading', () => { spinner.visibility = 'gone'; });
  spinner.visibility = contents.isLoading() ? 'visible' : 'gone';
}
```

**Effect**: `spinner` is shown while the web page loads and hidden when it is no longer loading.

## Corresponding Android API

Java has no corresponding method: it is `true` between `WebViewClient.onPageStarted()` and `onPageFinished()` (or a load error). The shape follows Electron's `contents.isLoading()`.

## See also

- [`did-start-loading`](did-start-loading-event.md), [`did-stop-loading`](did-stop-loading-event.md)
