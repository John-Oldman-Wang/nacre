---
type: reference
---

# `WebContentsDidFailLoadEvent()` constructor

The **`WebContentsDidFailLoadEvent()`** constructor creates a [`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md).

## Syntax

```
new WebContentsDidFailLoadEvent(type)
new WebContentsDidFailLoadEvent(type, { errorCode, errorDescription, validatedURL, isMainFrame, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The runtime fires `'did-fail-load'`.

**`options.errorCode`**

Optional. Corresponds to [`errorCode`](errorcode.md). An integer, converted with `Number()` and truncated toward zero. When omitted, it is `0`.

**`options.errorDescription`**

Optional. Corresponds to [`errorDescription`](errordescription.md). A string, converted with `String()`; `null` gives an empty string. When omitted, it is `''`.

**`options.validatedURL`**

Optional. Corresponds to [`validatedURL`](validatedurl.md). A string, converted with `String()`; `null` gives an empty string. When omitted, it is `''`.

**`options.isMainFrame`**

Optional. Corresponds to [`isMainFrame`](ismainframe.md). A boolean, converted by truthiness. When omitted, it is `true`.

**`options.cancelable`**

Optional. A boolean, converted by truthiness. When omitted, it is `false`.

When the whole options object is `null` or `undefined`, it is treated as an empty object; a member whose value is `undefined` is treated as not given.

### Return value

The new `WebContentsDidFailLoadEvent`.

### Exceptions

**`TypeError`**

- No event name is passed: `Failed to construct 'WebContentsDidFailLoadEvent': 1 argument required, but only 0 present.`
- `errorCode` isn't a finite number after conversion: `WebContentsDidFailLoadEvent: init.errorCode must be a finite number, got "abc"`, ending with the value that was passed in.
- It is called as a function, without `new`.

## Examples

```js
const event = new WebContentsDidFailLoadEvent('did-fail-load', { errorCode: -2.7, validatedURL: 'https://example.com/' });
console.log(event.errorCode, event.validatedURL, event.isMainFrame);
```

**Result**: the console prints `-2 https://example.com/ true`.

```js
const web = new WebView();
web.webContents.addEventListener('did-fail-load', (e) => {
  console.log('Received:', e.errorCode);
});
const result = web.webContents.dispatchEvent(new WebContentsDidFailLoadEvent('did-fail-load', { errorCode: -2 }));
console.log(result);
```

**Result**: the console prints `Received: -2`, then `true`. An event you fire yourself runs the listeners right away. The `WebView` doesn't need to be in an activity, and the web page itself isn't affected.

## Corresponding Android API

There is no corresponding system API. The runtime creates this event object in `WebViewClient.onReceivedError()`, with the fields coming from the `WebResourceRequest` and `WebResourceError` it receives.

## See also

- [`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md)
- [`did-fail-load`](../web-contents/did-fail-load-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): fire an event you created yourself
