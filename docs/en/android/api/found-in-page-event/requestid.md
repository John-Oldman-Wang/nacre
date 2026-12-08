---
type: reference
---

# `FoundInPageEvent`: `requestId` property

The **`requestId`** property tells which find this is the result of: it is the same as the return value of that [`findInPage()`](../web-contents/findinpage.md) call.

## Value

A number, an integer.

- Read-only. Assigning to it throws `TypeError`.
- On the same `webContents`, the first `findInPage()` has id 1, and each call after that goes up by 1.
- It must be given when created with [`new`](constructor.md).

## Examples

```js
/** @param {WebContents} contents @param {string} word */
function findOnce(contents, word) {
  const id = contents.findInPage(word);
  contents.addEventListener('found-in-page', (e) => {
    if (e.requestId === id && e.finalUpdate) console.log(word, 'found in', e.matches, 'places');
  });
}
```

**Effect**: It prints only the finished result of this find; results delivered for other, earlier finds are not printed.

## Corresponding Android API

There is no corresponding Java API: `WebView.FindListener` carries no request id. The name follows Electron's `requestId`.

## See also

- [`FoundInPageEvent`](../found-in-page-event.md)
- [`findInPage()`](../web-contents/findinpage.md)
