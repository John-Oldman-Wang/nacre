---
type: reference
native: "android.view.View#setMinimumWidth"
---

# `View`: `minimumWidth` property

The **`minimumWidth`** property is the view's minimum width, in [dp](../units.md). When the view's width is decided by its content (`width` in [`layout`](layout.md) is `'wrapContent'`), the measured width is never less than it.

## Value

A number, in dp, which can be fractional.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity; when written while in an activity, the system lays out again.
- Default: `0`.
- The value you write is converted with `Number()`: `'12'` gives 12, and `null` gives 0.

Invalid values:

- A value that can't be converted to a finite number (`undefined`, `'abc'`, `NaN`) throws `TypeError`: `minimumWidth: expected a finite number, got undefined`, and the value doesn't change.
- A negative number throws `RangeError`: `minimumWidth: -1 is negative`, and the value doesn't change.

When it takes effect:

- When `layout.width` is `'wrapContent'` and the content is narrower than it, the view is this wide.
- When `layout.width` is written as a concrete dp value or `'matchParent'`, it has no effect, and what is written is used.
- A plain `View` has no content, and `'wrapContent'` takes up all the space the parent gives, so it can't be seen there either. It is mainly used on [`TextView`](../text-view.md): when the text is very short, a button made of text still has a minimum width.
- When [`measure()`](measure.md) leaves the width unlimited, a plain `View` measures to the minimum width.

## Examples

```js
const tag = new TextView();
tag.minimumWidth = 40;
tag.minimumHeight = 32;
tag.layout = { width: 'wrapContent', height: 'wrapContent' };
console.log(tag.minimumWidth);
```

**Effect**: The console prints `40`. After `tag` is put into an activity, it is 40 × 32 dp even with empty text; when the text doesn't fit, it grows wider with the text.

```js
const box = new View();
try {
  box.minimumWidth = -1;
} catch (err) {
  console.log(err instanceof RangeError, box.minimumWidth);
}
```

**Result**: The console prints `true 0`: the negative number is rejected, and the value is still the default 0.

## Corresponding Android API

`View.setMinimumWidth(int)` and `getMinimumWidth()`. Java's unit is pixels; here it is dp.

## See also

- [`minimumHeight`](minimumheight.md): the minimum height
- [`layout`](layout.md): how large the view is in its parent
- [`measure()`](measure.md): measure once under conditions
