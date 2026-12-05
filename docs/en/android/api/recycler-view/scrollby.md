---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#scrollBy"
---

# `RecyclerView`: `scrollBy()` method

The **`scrollBy()`** method makes the list scroll a distance immediately, without animation.

## Syntax

```
scrollBy(dx, dy)
```

### Parameters

**`dx`**

How far to scroll horizontally, a number, in [dp](../units.md). Positive makes the content move left (you see the items on the right), and negative is the opposite. Write `0` on a vertical list.

**`dy`**

How far to scroll vertically, a number, in dp. Positive makes the content move up (you see the items below), and negative is the opposite. Write `0` on a horizontal list.

Both parameters must be passed.

### Return value

None (`undefined`).

### Exceptions

The parameters are checked first, and then whether the list is in an activity.

**`TypeError`**

- A parameter was left out: `Failed to execute 'scrollBy': 2 arguments required, but only 1 present.`
- A parameter isn't a finite number: for example `scrollBy: expected a finite number, got "x"`.

**`DOMException`**

`InvalidStateError`: when the list is free, `Failed to execute 'scrollBy': the view is not attached to an activity`.

## Description

- It scrolls immediately: reading the layout manager's `firstVisibleItemPosition` right after the call gives the new value.
- It stops when it reaches the end, the extra distance doesn't count, and no error is raised. `scrollBy(0, -100000)` scrolls back to the very top.
- After scrolling, [`scroll`](scroll-event.md) is dispatched, carrying how far it actually scrolled this time. This event arrives a little later, not before `scrollBy()` returns.
- The distance is converted to whole pixels by the activity's density, rounded to the nearest.

On a Pixel 6 (Android 17), for a list of 100 items of 64 dp each, after `scrollBy(0, 320)` item 5 was at the top, [`verticalScrollOffset`](verticalscrolloffset.md) was `320`, and the `scroll` event carried `dx` 0 and `dy` 320.

## Examples

```js
const list = new RecyclerView();
const lm = new LinearLayoutManager();
list.layoutManager = lm;
list.items = Array.from({ length: 100 }, (_, i) => 'row' + i);

const next = new TextView();
next.text = 'Scroll down a bit';
next.addEventListener('click', () => {
  list.scrollBy(0, 200);
  console.log(lm.firstVisibleItemPosition);
});
```

**Effect**: After the list and `next` are put in an activity, each tap scrolls the list down 200 dp, and the console prints which item is now the topmost visible one after scrolling.

## Corresponding Android API

`RecyclerView.scrollBy(int x, int y)`. Java uses pixels; here it is dp.

## See also

- [`smoothScrollBy()`](smoothscrollby.md): scroll with an animation
- [`scroll`](scroll-event.md): how far it scrolled
- [`RecyclerView`](../recycler-view.md#there-is-no-absolute-scroll-position)
