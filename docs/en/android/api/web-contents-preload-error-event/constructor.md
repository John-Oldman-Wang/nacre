---
type: reference
---

# `WebContentsPreloadErrorEvent()` constructor

The **`WebContentsPreloadErrorEvent()`** constructor creates a [`WebContentsPreloadErrorEvent`](../web-contents-preload-error-event.md).

## Syntax

```
new WebContentsPreloadErrorEvent(type, { error })
new WebContentsPreloadErrorEvent(type, { preloadPath, error, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The runtime fires `'preload-error'`.

**`options.preloadPath`**

Optional. Corresponds to [`preloadPath`](preloadpath.md). A string, converted with `String()`; `null` gives an empty string. When omitted, it is `''`.

**`options.error`**

Required. Corresponds to [`error`](error.md). An `Error`, stored as given, without conversion.

**`options.cancelable`**

Optional. A boolean, converted by truthiness. When omitted, it is `false`.

A member whose value is `undefined` is treated as not given.

### Return value

The new `WebContentsPreloadErrorEvent`.

### Exceptions

**`TypeError`**

- No event name is passed: `Failed to construct 'WebContentsPreloadErrorEvent': 1 argument required, but only 0 present.`
- `options` is missing, `null`, or `options.error` is missing: `Failed to construct 'WebContentsPreloadErrorEvent': init.error is required`.
- `options.error` is not an `Error`: for example, passing `'boom'` throws `WebContentsPreloadErrorEvent: init.error must be an Error, got "boom"`.
- It is called as a function, without `new`.

## Examples

```js
const event = new WebContentsPreloadErrorEvent('preload-error', { preloadPath: 'web/preload.js', error: new Error('broken') });
console.log(event.preloadPath, event.error.message);
```

**Result**: the console prints `web/preload.js broken`.

```js
const web = new WebView();
web.webContents.addEventListener('preload-error', (e) => {
  console.log('Received:', e.preloadPath);
});
const result = web.webContents.dispatchEvent(new WebContentsPreloadErrorEvent('preload-error', { preloadPath: 'web/preload.js', error: new Error('broken') }));
console.log(result);
```

**Result**: the console prints `Received: web/preload.js`, then `true`. An event you fire yourself runs the listeners right away. The `WebView` doesn't need to be in an activity, and the web page itself isn't affected.

## Corresponding Android API

There is no corresponding system API. The runtime catches the exception the preload script throws in the web page, hands it back to the app, and creates this event object.

## See also

- [`WebContentsPreloadErrorEvent`](../web-contents-preload-error-event.md)
- [`preload-error`](../web-contents/preload-error-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): fire an event you created yourself
