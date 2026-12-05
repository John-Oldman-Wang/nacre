---
type: reference
---

# `WebContentsPageTitleUpdatedEvent()` constructor

The **`WebContentsPageTitleUpdatedEvent()`** constructor creates a [`WebContentsPageTitleUpdatedEvent`](../web-contents-page-title-updated-event.md).

## Syntax

```
new WebContentsPageTitleUpdatedEvent(type)
new WebContentsPageTitleUpdatedEvent(type, { title, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The runtime fires `'page-title-updated'`.

**`options.title`**

Optional. Corresponds to [`title`](title.md). A string, converted with `String()`; `null` gives an empty string. When omitted, it is `''`.

**`options.cancelable`**

Optional. A boolean, converted by truthiness. When omitted, it is `false`.

When the whole options object is `null` or `undefined`, it is treated as an empty object; a member whose value is `undefined` is treated as not given.

### Return value

The new `WebContentsPageTitleUpdatedEvent`.

### Exceptions

**`TypeError`**

- No event name is passed: `Failed to construct 'WebContentsPageTitleUpdatedEvent': 1 argument required, but only 0 present.`
- It is called as a function, without `new`.

## Examples

```js
const event = new WebContentsPageTitleUpdatedEvent('page-title-updated', { title: 'Home' });
console.log(event.title, event.cancelable);
```

**Result**: the console prints `Home false`.

```js
const web = new WebView();
web.webContents.addEventListener('page-title-updated', (e) => {
  console.log('Received:', e.title);
});
const result = web.webContents.dispatchEvent(new WebContentsPageTitleUpdatedEvent('page-title-updated', { title: 'Home' }));
console.log(result);
```

**Result**: the console prints `Received: Home`, then `true`. An event you fire yourself runs the listeners right away. The `WebView` doesn't need to be in an activity, and the web page itself isn't affected.

## Corresponding Android API

There is no corresponding system API. The runtime creates this event object in `WebChromeClient.onReceivedTitle()`.

## See also

- [`WebContentsPageTitleUpdatedEvent`](../web-contents-page-title-updated-event.md)
- [`page-title-updated`](../web-contents/page-title-updated-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): fire an event you created yourself
