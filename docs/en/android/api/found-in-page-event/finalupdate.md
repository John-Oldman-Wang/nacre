---
type: reference
native: "android.webkit.WebView.FindListener#onFindResultReceived"
---

# `FoundInPageEvent`: `finalUpdate` property

The **`finalUpdate`** property tells whether counting has finished for this find.

## Value

A boolean.

- Read-only. Assigning to it throws `TypeError`.
- `true`: counting has finished, and [`matches`](matches.md) is the final count. The last `found-in-page` of a request is `true`.
- `false`: a count the system reported first, before counting finished; another `found-in-page` will follow.
- When omitted on creation with [`new`](constructor.md), it is `false`.

## Examples

```js
/** @param {WebContents} contents */
function logFinal(contents) {
  contents.addEventListener('found-in-page', (e) => {
    if (e.finalUpdate) console.log('Found in', e.matches, 'places');
  });
}
```

**Effect**: Each find prints only one line, with the count after counting has finished.

## Corresponding Android API

The third argument of `WebView.FindListener.onFindResultReceived()`, `isDoneCounting`. The name follows Electron's `finalUpdate`.

## See also

- [`FoundInPageEvent`](../found-in-page-event.md)
- [`found-in-page`](../web-contents/found-in-page-event.md)
