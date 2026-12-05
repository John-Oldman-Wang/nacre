---
type: reference
---

# `WebContentsRenderProcessGoneEvent()` constructor

The **`WebContentsRenderProcessGoneEvent()`** constructor creates a [`WebContentsRenderProcessGoneEvent`](../web-contents-render-process-gone-event.md).

## Syntax

```
new WebContentsRenderProcessGoneEvent(type)
new WebContentsRenderProcessGoneEvent(type, { reason, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The runtime fires `'render-process-gone'`.

**`options.reason`**

Optional. Corresponds to [`reason`](reason.md). A string, converted with `String()`; `null` gives an empty string. When omitted, it is `'crashed'`. The runtime doesn't check that it is `'crashed'` or `'killed'`; the type definitions only allow these two.

**`options.cancelable`**

Optional. A boolean, converted by truthiness. When omitted, it is `false`.

When the whole options object is `null` or `undefined`, it is treated as an empty object; a member whose value is `undefined` is treated as not given.

### Return value

The new `WebContentsRenderProcessGoneEvent`.

### Exceptions

**`TypeError`**

- No event name is passed: `Failed to construct 'WebContentsRenderProcessGoneEvent': 1 argument required, but only 0 present.`
- It is called as a function, without `new`.

## Examples

```js
const event = new WebContentsRenderProcessGoneEvent('render-process-gone', { reason: 'killed' });
console.log(event.reason);
console.log(new WebContentsRenderProcessGoneEvent('render-process-gone').reason);
```

**Result**: the console prints `killed`, then `crashed`.

```js
const web = new WebView();
web.webContents.addEventListener('render-process-gone', (e) => {
  console.log('Received:', e.reason);
});
const result = web.webContents.dispatchEvent(new WebContentsRenderProcessGoneEvent('render-process-gone', { reason: 'killed' }));
console.log(result);
```

**Result**: the console prints `Received: killed`, then `true`. An event you fire yourself runs the listeners right away. The `WebView` doesn't need to be in an activity, and the web page itself isn't affected. An event you fire yourself doesn't make the web page unusable: `isCrashed()` is still `false`.

## Corresponding Android API

There is no corresponding system API. The runtime creates this event object in `WebViewClient.onRenderProcessGone()`, with the fields coming from the `RenderProcessGoneDetail` it receives.

## See also

- [`WebContentsRenderProcessGoneEvent`](../web-contents-render-process-gone-event.md)
- [`render-process-gone`](../web-contents/render-process-gone-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): fire an event you created yourself
