---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#scrollToPositionWithOffset"
---

# `RecyclerView`: `scrollToPosition()` method

The **`scrollToPosition()`** method makes the list jump to an item, without animation.

## Syntax

```
scrollToPosition(position)
scrollToPosition(position, { offset })
```

### Parameters

**`position`**

The index in [`items`](items.md) of the item to jump to, an integer. A fractional number is truncated toward zero.

**`options.offset`**

Optional. A number, in [dp](../units.md).

- Not given: it scrolls the minimum distance that makes the item fully visible. If the item is below the visible range, it stops at the end of the list; if above, at the start of the list; if it is already fully visible, nothing moves.
- Given: the item is placed at the start of the list, and then moved in by `offset` dp. The start is counted from inside the list's padding. `0` makes it flush with the start.

When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

None (`undefined`).

### Exceptions

The parameters are checked first, and then whether the list is in an activity.

**`TypeError`**

- No argument was passed: `Failed to execute 'scrollToPosition': 1 argument required, but only 0 present.`
- `position` isn't a finite number: for example `scrollToPosition: expected a finite number, got "x"`.
- options isn't an object: `scrollToPosition: the options are not an object`.
- `offset` isn't a finite number: for example `scrollToPosition: offset: expected a finite number, got "x"`.

**`RangeError`**

`position` isn't within the range of `items`: for example `Failed to execute 'scrollToPosition' on 'RecyclerView': position 3 is out of range [0, 2]`.

**`DOMException`**

`InvalidStateError`: when the list is free, `Failed to execute 'scrollToPosition': the view is not attached to an activity`.

## Description

- It doesn't scroll immediately: it jumps only the next time the list is laid out. Reading the layout manager's `firstVisibleItemPosition` right after the call still gives the old value. To do something after it has jumped, listen for [`scroll`](scroll-event.md).
- On a Pixel 6 (Android 17), for a list of 100 items of 64 dp each, calling `scrollToPosition(50)` from the very top, item 50 stopped at the end; then `scrollToPosition(48)`, which was already fully visible, didn't move; `scrollToPosition(10)`, item 10 stopped at the start. With `scrollToPosition(60, { offset: 128 })`, item 60 was 128 dp from the start and item 58 was at the top.

## Examples

```js
const list = new RecyclerView();
const lm = new LinearLayoutManager();
list.layoutManager = lm;
list.items = Array.from({ length: 100 }, (_, i) => 'row' + i);

const toTop = new TextView();
toTop.text = 'Back to top';
toTop.addEventListener('click', () => {
  list.scrollToPosition(0, { offset: 0 });
});
```

**Effect**: After the list and `toTop` are put in an activity, tapping "Back to top" makes the list jump back to the first item immediately, with the first item flush with the start.

```js
const list = new RecyclerView();
list.items = ['a', 'b', 'c'];
try {
  list.scrollToPosition(5);
} catch (err) {
  console.log(String(err));
}
```

**Result**: The console prints `RangeError: Failed to execute 'scrollToPosition' on 'RecyclerView': position 5 is out of range [0, 2]`. The range is checked before whether the list is in an activity, so a free list also throws `RangeError`.

## Corresponding Android API

Without `offset` it is `RecyclerView.scrollToPosition(int)`, and with it, `LinearLayoutManager.scrollToPositionWithOffset(int, int)` (for a staggered grid, the method of the same name on `StaggeredGridLayoutManager`). Java's `offset` is pixels; here it is dp.

## See also

- [`smoothScrollToPosition()`](smoothscrolltoposition.md): scroll over with an animation
- [`scrollBy()`](scrollby.md): scroll a distance
- [`RecyclerView`](../recycler-view.md#there-is-no-absolute-scroll-position)
