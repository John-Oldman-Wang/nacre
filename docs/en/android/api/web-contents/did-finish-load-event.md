---
type: reference
native: "android.webkit.WebViewClient#onPageFinished"
---

# `WebContents`: `did-finish-load` event

The **`did-finish-load`** event is dispatched when the web page has finished loading.

## Syntax

```
contents.addEventListener('did-finish-load', (event) => {})
```

## Event object

[`Event`](../../../api/event.md), with no fields besides `type` and `target`. It can't be canceled.

## When it is dispatched

When the web page's main document has finished loading, before [`did-stop-loading`](did-stop-loading-event.md). It isn't dispatched when the load fails or is stopped by [`stop()`](stop.md), or when only the part after `#` changed.

For a successful load, the four events come in the order `did-start-loading` → `did-navigate` → `did-finish-load` → `did-stop-loading`. By the time the `Promise` returned by `loadURL()` fulfills, all of these events have been dispatched.

The title may arrive after this event. To get the title, listen for [`page-title-updated`](page-title-updated-event.md).

## Examples

```js
/** @param {WebContents} contents */
function greetPage(contents) {
  contents.addEventListener('did-finish-load', () => {
    contents.send('hello', 'from app');
  });
}
```

**Effect**: Each time the web page finishes loading, the app sends a `hello` message to its preload script. If no preload script is configured, the message is dropped without an error.

## Corresponding Android API

`WebViewClient.onPageFinished()`, for the call that wasn't stopped. The event name follows Electron's `did-finish-load`.

## See also

- [`did-fail-load`](did-fail-load-event.md)
- [`loadURL()`](loadurl.md)
