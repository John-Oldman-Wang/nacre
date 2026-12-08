---
type: reference
---

# `FoundInPageEvent()` constructor

The **`FoundInPageEvent()`** constructor creates a [`FoundInPageEvent`](../found-in-page-event.md).

## Syntax

```
new FoundInPageEvent(type, { requestId })
new FoundInPageEvent(type, { requestId, activeMatchOrdinal, matches, finalUpdate, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The runtime fires `'found-in-page'`.

**`options.requestId`**

Required. Corresponds to [`requestId`](requestid.md). Converted with `Number()`, then truncated toward zero.

**`options.activeMatchOrdinal`**, **`options.matches`**

Optional. Correspond to [`activeMatchOrdinal`](activematchordinal.md) and [`matches`](matches.md). Converted with `Number()`, then truncated toward zero. When omitted, they are `0`.

**`options.finalUpdate`**

Optional. Corresponds to [`finalUpdate`](finalupdate.md). A boolean, converted by truthiness. When omitted, it is `false`.

**`options.cancelable`**

Optional. A boolean, converted by truthiness. When omitted, it is `false`.

A member whose value is `undefined` is treated as not given.

### Return value

The new `FoundInPageEvent`.

### Exceptions

**`TypeError`**

- No event name is passed: `Failed to construct 'FoundInPageEvent': 1 argument required, but only 0 present.`
- No options are passed, or `requestId` isn't given: `Failed to construct 'FoundInPageEvent': required member requestId is undefined.`
- `requestId`, `activeMatchOrdinal`, or `matches` isn't a finite number: for example `FoundInPageEvent: init.matches must be a finite number, got "x"`.
- It is called as a function, without `new`.

## Examples

```js
const event = new FoundInPageEvent('found-in-page', { requestId: 1, activeMatchOrdinal: 2, matches: 3, finalUpdate: true });
console.log(event.requestId, event.activeMatchOrdinal, event.matches, event.finalUpdate);
const partial = new FoundInPageEvent('found-in-page', { requestId: 1 });
console.log(partial.activeMatchOrdinal, partial.matches, partial.finalUpdate);
```

**Result**: the console prints `1 2 3 true`, then `0 0 false`.

```js
const web = new WebView();
web.webContents.addEventListener('found-in-page', (e) => {
  console.log('Received:', e.activeMatchOrdinal + ' / ' + e.matches);
});
web.webContents.dispatchEvent(new FoundInPageEvent('found-in-page', { requestId: 1, activeMatchOrdinal: 1, matches: 4, finalUpdate: true }));
```

**Result**: the console prints `Received: 1 / 4`. An event you fire yourself runs the listeners right away. The `WebView` doesn't need to be in an activity, and the web page itself isn't affected.

```js
try {
  new FoundInPageEvent('found-in-page', /** @type {any} */ ({ matches: 3 }));
} catch (err) {
  console.log(err.name);
}
```

**Result**: the console prints `TypeError`: `requestId` wasn't given.

## Corresponding Android API

There is no corresponding system API. The runtime creates this event object in `WebView.FindListener.onFindResultReceived()`.

## See also

- [`FoundInPageEvent`](../found-in-page-event.md)
- [`found-in-page`](../web-contents/found-in-page-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md): fire an event you created yourself
