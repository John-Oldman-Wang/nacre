---
type: reference
---

# `WebContentsWillNavigateEvent()` constructor

The **`WebContentsWillNavigateEvent()`** constructor creates a [`WebContentsWillNavigateEvent`](../web-contents-will-navigate-event.md).

## Syntax

```
new WebContentsWillNavigateEvent(type)
new WebContentsWillNavigateEvent(type, { url, isMainFrame, hasGesture, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The runtime fires `'will-navigate'`.

**`options.url`**

Optional. Corresponds to [`url`](url.md). A string, converted with `String()`; `null` gives an empty string. When omitted, it is `''`.

**`options.isMainFrame`**

Optional. Corresponds to [`isMainFrame`](ismainframe.md). A boolean, converted by truthiness. When omitted, it is `true`.

**`options.hasGesture`**

Optional. Corresponds to [`hasGesture`](hasgesture.md). A boolean, converted by truthiness. When omitted, it is `false`.

**`options.cancelable`**

Optional. A boolean, converted by truthiness. When omitted, it is `false`. For a `will-navigate` the runtime fires, it is `true`.

When the whole options object is `null` or `undefined`, it is treated as an empty object; a member whose value is `undefined` is treated as not given.

### Return value

The new `WebContentsWillNavigateEvent`.

### Exceptions

**`TypeError`**

- No event name is passed: `Failed to construct 'WebContentsWillNavigateEvent': 1 argument required, but only 0 present.`
- It is called as a function, without `new`.

## Examples

```js
const event = new WebContentsWillNavigateEvent('will-navigate', { url: 'https://example.com/', cancelable: true });
console.log(event.url, event.hasGesture, event.cancelable);
console.log(new WebContentsWillNavigateEvent('will-navigate').isMainFrame);
```

**Result**: the console prints `https://example.com/ false true`, then `true`.

```js
const web = new WebView();
web.webContents.addEventListener('will-navigate', (e) => {
  console.log('Received:', e.url);
  e.preventDefault();
});
const result = web.webContents.dispatchEvent(new WebContentsWillNavigateEvent('will-navigate', { url: 'https://other.site/', cancelable: true }));
console.log(result);
```

**Result**: the console prints `Received: https://other.site/`, then `false`. An event you fire yourself runs the listeners right away. The `WebView` doesn't need to be in an activity, and the web page itself isn't affected. `dispatchEvent()` returns `false` because the listener called `preventDefault()`.

## Corresponding Android API

There is no corresponding system API. The runtime creates this event object in `WebViewClient.shouldOverrideUrlLoading()`, with the fields coming from the `WebResourceRequest` it receives.

## See also

- [`WebContentsWillNavigateEvent`](../web-contents-will-navigate-event.md)
- [`will-navigate`](../web-contents/will-navigate-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): fire an event you created yourself
