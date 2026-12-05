---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#smoothScrollBy"
---

# `RecyclerView`: `smoothScrollBy()` method

The **`smoothScrollBy()`** method makes the list scroll a distance with an animation.

## Syntax

```
smoothScrollBy(dx, dy)
smoothScrollBy(dx, dy, { duration })
```

### Parameters

**`dx`**

How far to scroll horizontally, a number, in [dp](../units.md). Positive makes the content move left, and negative is the opposite.

**`dy`**

How far to scroll vertically, a number, in dp. Positive makes the content move up, and negative is the opposite.

**`options.duration`**

Optional. How long to scroll, an integer, in milliseconds, 0 or greater; a fractional number is truncated toward zero. When not given, the system decides by the distance.

When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

None (`undefined`).

### Exceptions

The parameters are checked first, and then whether the list is in an activity.

**`TypeError`**

- A parameter was left out: `Failed to execute 'smoothScrollBy': 2 arguments required, but only 1 present.`
- `dx` or `dy` isn't a finite number: for example `smoothScrollBy: expected a finite number, got "x"`.
- options isn't an object: `smoothScrollBy: the options are not an object`.
- `duration` isn't a finite number: for example `smoothScrollBy: duration: expected a finite number, got "x"`.

**`RangeError`**

`duration` is negative: `smoothScrollBy: duration: expected an integer not less than 0, got -1`.

**`DOMException`**

`InvalidStateError`: when the list is free, `Failed to execute 'smoothScrollBy': the view is not attached to an activity`.

## Description

- While it scrolls, [`scrollState`](scrollstate.md) is `'settling'`, and after it stops it is `'idle'`.
- Calling [`stopScroll()`](stopscroll.md) while it scrolls stops it immediately.
- When the list has [`snap`](snap.md) set, it also aligns after scrolling: on a Pixel 6 (Android 17), for a paging list with each page one screen wide, scrolling 30% of a page springs back to this page when it stops; scrolling 70% of a page stops at the next page.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = Array.from({ length: 100 }, (_, i) => 'row' + i);

const more = new TextView();
more.text = 'Down two rows';
more.addEventListener('click', () => {
  list.smoothScrollBy(0, 128, { duration: 200 });
});
```

**Effect**: After the list and `more` are put in an activity, each tap scrolls the list down 128 dp over 200 milliseconds. With rows 64 dp tall, that is exactly two rows.

## Corresponding Android API

`RecyclerView.smoothScrollBy(int dx, int dy, Interpolator interpolator, int duration)`. Java uses pixels; here it is dp. When `duration` isn't given, it is like Java's `UNDEFINED_DURATION`.

## See also

- [`scrollBy()`](scrollby.md): scroll immediately, without animation
- [`stopScroll()`](stopscroll.md): stop
