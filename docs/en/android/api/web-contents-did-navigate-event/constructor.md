---
type: reference
---

# `WebContentsDidNavigateEvent()` constructor

The **`WebContentsDidNavigateEvent()`** constructor creates a [`WebContentsDidNavigateEvent`](../web-contents-did-navigate-event.md).

## Syntax

```
new WebContentsDidNavigateEvent(type)
new WebContentsDidNavigateEvent(type, { url, httpResponseCode, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The runtime fires `'did-navigate'`.

**`options.url`**

Optional. Corresponds to [`url`](url.md). A string, converted with `String()`; `null` gives an empty string. When omitted, it is `''`.

**`options.httpResponseCode`**

Optional. Corresponds to [`httpResponseCode`](httpresponsecode.md). A number or `null`, stored as given, without conversion. When omitted, it is `null`.

**`options.cancelable`**

Optional. A boolean, converted by truthiness. When omitted, it is `false`.

When the whole options object is `null` or `undefined`, it is treated as an empty object; a member whose value is `undefined` is treated as not given.

### Return value

The new `WebContentsDidNavigateEvent`.

### Exceptions

**`TypeError`**

- No event name is passed: `Failed to construct 'WebContentsDidNavigateEvent': 1 argument required, but only 0 present.`
- It is called as a function, without `new`.

## Examples

```js
const event = new WebContentsDidNavigateEvent('did-navigate', { url: 'https://example.com/missing', httpResponseCode: 404 });
console.log(event.url, event.httpResponseCode);
console.log(new WebContentsDidNavigateEvent('did-navigate').httpResponseCode);
```

**Result**: the console prints `https://example.com/missing 404`, then `null`.

```js
const web = new WebView();
web.webContents.addEventListener('did-navigate', (e) => {
  console.log('Received:', e.url);
});
const result = web.webContents.dispatchEvent(new WebContentsDidNavigateEvent('did-navigate', { url: 'https://example.com/' }));
console.log(result);
```

**Result**: the console prints `Received: https://example.com/`, then `true`. An event you fire yourself runs the listeners right away. The `WebView` doesn't need to be in an activity, and the web page itself isn't affected.

## Corresponding Android API

There is no corresponding system API. The runtime creates this event object in `WebViewClient.onPageStarted()`.

## See also

- [`WebContentsDidNavigateEvent`](../web-contents-did-navigate-event.md)
- [`did-navigate`](../web-contents/did-navigate-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): fire an event you created yourself
