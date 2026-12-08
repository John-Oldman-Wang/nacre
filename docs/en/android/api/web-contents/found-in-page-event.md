---
type: reference
native: "android.webkit.WebView.FindListener#onFindResultReceived"
---

# `WebContents`: `found-in-page` event

The **`found-in-page`** event delivers the results of [`findInPage()`](findinpage.md): how many places were found and which one is current.

## Syntax

```
contents.addEventListener('found-in-page', (event) => {})
```

## Event object

[`FoundInPageEvent`](../found-in-page-event.md), which has four fields besides `type` and `target`:

| Field | Type | Meaning |
| --- | --- | --- |
| [`requestId`](../found-in-page-event/requestid.md) | number | Which `findInPage()` call this is the result of; the same as its return value |
| [`activeMatchOrdinal`](../found-in-page-event/activematchordinal.md) | number | Which match is current, counted from 1; `0` when nothing was found |
| [`matches`](../found-in-page-event/matches.md) | number | How many places were found |
| [`finalUpdate`](../found-in-page-event/finalupdate.md) | boolean | Whether counting has finished. When `true`, `matches` is the final count |

It can't be canceled.

## When it is dispatched

- After each `findInPage()` call, once the system has counted the places found. It is dispatched on the next turn: it hasn't come yet when `findInPage()` returns.
- One request may dispatch it more than once: the system may first report a count that isn't finished, with `finalUpdate` `false`; the last one has `finalUpdate` `true`.
- It is dispatched when nothing is found too, with `matches` and `activeMatchOrdinal` both `0`.
- It is also dispatched when `findNext: true` moves to the next or previous match; `activeMatchOrdinal` is the match moved to.

You can add listeners while the view is free.

## Examples

```js
/** @param {WebContents} contents @param {TextView} counter */
function showCount(contents, counter) {
  contents.addEventListener('found-in-page', (e) => {
    if (!e.finalUpdate) return;
    counter.text = e.matches === 0 ? 'Not found' : e.activeMatchOrdinal + ' / ' + e.matches;
  });
}
```

**Effect**: After each find or move to the next match, `counter` shows "match N / total", for example `2 / 3`; when nothing is found it shows `Not found`.

## Corresponding Android API

`WebView.FindListener.onFindResultReceived(activeMatchOrdinal, numberOfMatches, isDoneCounting)`, set with `WebView.setFindListener()`. Java's `activeMatchOrdinal` counts from 0, here it counts from 1; Java has no request id. The event name follows Electron's `found-in-page`.

## See also

- [`findInPage()`](findinpage.md)
- [`FoundInPageEvent`](../found-in-page-event.md)
