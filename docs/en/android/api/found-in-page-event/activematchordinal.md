---
type: reference
native: "android.webkit.WebView.FindListener#onFindResultReceived"
---

# `FoundInPageEvent`: `activeMatchOrdinal` property

The **`activeMatchOrdinal`** property is the position of the current match among the places found, counted from 1.

## Value

A number, an integer.

- Read-only. Assigning to it throws `TypeError`.
- When something was found, it is from `1` to [`matches`](matches.md). After finding anew it is the new current match; after moving with `findNext: true` it is the match moved to.
- When nothing was found, it is `0`.
- When omitted on creation with [`new`](constructor.md), it is `0`.

## Examples

```js
/** @param {WebContents} contents */
function logPosition(contents) {
  contents.addEventListener('found-in-page', (e) => {
    if (e.finalUpdate && e.matches > 0) console.log('Match', e.activeMatchOrdinal, 'of', e.matches);
  });
}
```

**Effect**: With 3 places of `apple` in the web page, calling `findInPage('apple')` prints `Match 1 of 3`; calling `findInPage('apple', { findNext: true })` then prints `Match 2 of 3`.

## Corresponding Android API

The first argument of `WebView.FindListener.onFindResultReceived()`, `activeMatchOrdinal`. Java counts from 0, here it counts from 1; when nothing was found both are 0.

## See also

- [`FoundInPageEvent`](../found-in-page-event.md)
- [`matches`](matches.md)
