---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#stopScroll"
---

# `RecyclerView`: `stopScroll()` method

The **`stopScroll()`** method stops a scroll in progress immediately: the glide after a finger flick, or the animation of [`smoothScrollBy()`](smoothscrollby.md) or [`smoothScrollToPosition()`](smoothscrolltoposition.md).

## Syntax

```
stopScroll()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

**`DOMException`**

`InvalidStateError`: when the list is free, `Failed to execute 'stopScroll': the view is not attached to an activity`.

## Description

Reading [`scrollState`](scrollstate.md) right after the call gives `'idle'`. After that the list no longer scrolls, and stays where it stopped midway.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = Array.from({ length: 200 }, (_, i) => 'row' + i);

const stop = new TextView();
stop.text = 'Stop';
stop.addEventListener('click', () => {
  list.stopScroll();
  console.log(list.scrollState);
});
```

**Effect**: After the list and `stop` are put in an activity, flick the list with a finger, and tap "Stop" while it is still gliding: the list stops immediately, and the console prints `idle`.

## Corresponding Android API

`RecyclerView.stopScroll()`.

## See also

- [`scrollState`](scrollstate.md)
- [`smoothScrollBy()`](smoothscrollby.md)
