---
type: reference
native: "android.webkit.WebViewClient#onPageStarted"
---

# `WebContents`: `did-start-loading` event

The **`did-start-loading`** event is dispatched when the web page starts loading.

## Syntax

```
contents.addEventListener('did-start-loading', (event) => {})
```

## Event object

[`Event`](../../../api/event.md), with no fields besides `type` and `target`. It can't be canceled.

## When it is dispatched

- When the system starts loading after the app calls [`loadURL()`](loadurl.md), [`loadFile()`](loadfile.md), [`reload()`](reload.md), back, or forward.
- When a new document starts loading because the user tapped a link in the web page or a script in the web page navigated.
- It is also dispatched when the load fails, followed by [`did-fail-load`](did-fail-load-event.md) and [`did-stop-loading`](did-stop-loading-event.md).

It is dispatched once per load and is paired with [`did-stop-loading`](did-stop-loading-event.md). It isn't dispatched when only the part after `#` changed. From this event on, [`isLoading()`](isloading.md) is `true`.

## Examples

```js
/** @param {WebContents} contents @param {View} spinner */
function trackLoading(contents, spinner) {
  contents.addEventListener('did-start-loading', () => { spinner.visibility = 'visible'; });
  contents.addEventListener('did-stop-loading', () => { spinner.visibility = 'gone'; });
}
```

**Effect**: `spinner` is shown while the web page loads and hidden after the load finishes, fails, or is stopped.

## Corresponding Android API

`WebViewClient.onPageStarted()`, the first call of a load. The event name follows Electron's `did-start-loading`.

## See also

- [`did-stop-loading`](did-stop-loading-event.md)
- [Knowing how far loading has gotten](../../guides/web-pages.md#knowing-how-far-loading-has-gotten)
