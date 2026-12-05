---
type: reference
---

# `WebContentsPreloadErrorEvent`: `error` property

The **`error`** property is what the preload script threw, rebuilt on the app side as an `Error`.

## Value

An `Error`.

- Read-only. Assigning to it throws `TypeError`.
- Its `message` is the result of the web page converting the thrown value to a string (`String(error)`). When the preload script does `throw new Error("broken")`, `message` is `'Error: broken'`.
- The error type, `stack`, and other properties on the web page's side don't get across: it is always an `Error`, not a subclass such as `TypeError`.
- When the event is created with [`new`](constructor.md) without it, it is `null`.

## Examples

```js
/** @param {WebContents} contents */
function reportPreload(contents) {
  contents.addEventListener('preload-error', (e) => {
    console.error(e.error.message);
  });
}
```

**Effect**: when the preload script does `throw new Error("broken")`, the console prints `Error: broken`.

## Corresponding Android API

There is no corresponding Android API.

## See also

- [`WebContentsPreloadErrorEvent`](../web-contents-preload-error-event.md)
- [Preload scripts](../web-view.md#preload-scripts)
