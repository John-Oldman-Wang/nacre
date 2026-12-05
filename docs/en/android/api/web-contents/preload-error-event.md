---
type: reference
native: "androidx.webkit.WebViewCompat#addDocumentStartJavaScript"
---

# `WebContents`: `preload-error` event

The **`preload-error`** event is dispatched when the preload script throws an exception while running.

## Syntax

```
contents.addEventListener('preload-error', (event) => {})
```

## Event object

[`WebContentsPreloadErrorEvent`](../web-contents-preload-error-event.md), which has two fields besides `type` and `target`:

| Field | Type | Meaning |
| --- | --- | --- |
| [`preloadPath`](../web-contents-preload-error-event/preloadpath.md) | string | The path written in `webPreferences.preload` when the `WebView` was created |
| [`error`](../web-contents-preload-error-event/error.md) | `Error` | The error that was thrown |

It can't be canceled.

## When it is dispatched

The preload script runs when each web page starts loading, and the event is dispatched when it throws an exception partway through, once per web page.

- The statements before the throw have already run.
- The web page loads as usual.
- If the preload script's file can't be read or has a syntax error, this event isn't dispatched: `new WebView()` throws right away; see [`WebView()`](../web-view/constructor.md#exceptions).

## Examples

```js
/** @param {WebContents} contents */
function reportPreload(contents) {
  contents.addEventListener('preload-error', (e) => {
    console.error('Preload script failed', e.preloadPath, e.error.message);
  });
}
```

**Effect**: When the preload script contains `throw new Error("broken")`, each time the web page loads, the app's console prints `Preload script failed`, the path, and `Error: broken` once.

## Corresponding Android API

Java has no corresponding callback: the preload script is injected with AndroidX `webkit`'s `WebViewCompat.addDocumentStartJavaScript()`, and the runtime catches the exception it throws in the web page and hands it back to the app. The event name follows Electron's `preload-error`.

## See also

- [Preload scripts](../web-view.md#preload-scripts)
- [`WebContentsPreloadErrorEvent`](../web-contents-preload-error-event.md)
