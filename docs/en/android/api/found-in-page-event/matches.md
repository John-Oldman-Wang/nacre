---
type: reference
native: "android.webkit.WebView.FindListener#onFindResultReceived"
---

# `FoundInPageEvent`: `matches` property

The **`matches`** property is how many places were found in the web page.

## Value

A number, an integer, `0` or greater.

- Read-only. Assigning to it throws `TypeError`.
- Finding ignores case: when finding `'apple'`, both `apple` and `Apple` count.
- When [`finalUpdate`](finalupdate.md) is `false`, this may be a count that isn't finished; when `finalUpdate` is `true`, it is the final count.
- When nothing was found, it is `0`.
- When omitted on creation with [`new`](constructor.md), it is `0`.

## Examples

```js
/** @param {WebContents} contents */
function reportMissing(contents) {
  contents.addEventListener('found-in-page', (e) => {
    if (e.finalUpdate && e.matches === 0) console.log('The page does not contain this text');
  });
}
```

**Effect**: When finding text the web page doesn't contain, the console prints `The page does not contain this text`.

## Corresponding Android API

The second argument of `WebView.FindListener.onFindResultReceived()`, `numberOfMatches`. The name follows Electron's `matches`.

## See also

- [`FoundInPageEvent`](../found-in-page-event.md)
- [`activeMatchOrdinal`](activematchordinal.md)
