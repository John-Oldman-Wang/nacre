---
type: reference
native: "android.view.View#setMinimumHeight"
---

# `View`: `minimumHeight` property

The **`minimumHeight`** property is the view's minimum height, in [dp](../units.md). When the view's height is decided by its content (`height` in [`layout`](layout.md) is `'wrapContent'`), the measured height is never less than it.

## Value

A number, in dp, which can be fractional.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity; when written while in an activity, the system lays out again.
- Default: `0`.
- The value you write is converted with `Number()`: `'12'` gives 12, and `null` gives 0.

Invalid values:

- A value that can't be converted to a finite number (`undefined`, `'abc'`, `NaN`) throws `TypeError`: `minimumHeight: expected a finite number, got undefined`, and the value doesn't change.
- A negative number throws `RangeError`: `minimumHeight: -1 is negative`, and the value doesn't change.

When it takes effect:

- When `layout.height` is `'wrapContent'` and the content is shorter than it, the view is this tall.
- When `layout.height` is written as a concrete dp value or `'matchParent'`, it has no effect, and what is written is used.
- A plain `View` has no content, and `'wrapContent'` takes up all the space the parent gives, so it can't be seen there either. It is mainly used on [`TextView`](../text-view.md): when the text is very short, a button made of text still has a minimum height.
- When [`measure()`](measure.md) leaves the height unlimited, a plain `View` measures to the minimum height.

## Examples

```js
const tag = new TextView();
tag.minimumWidth = 40;
tag.minimumHeight = 32;
tag.layout = { width: 'wrapContent', height: 'wrapContent' };
console.log(tag.minimumHeight);
```

**Effect**: The console prints `32`. After `tag` is put into an activity, it is 40 × 32 dp even with empty text; when the text doesn't fit, it grows taller with the text.

```js
const box = new View();
try {
  box.minimumHeight = -1;
} catch (err) {
  console.log(err instanceof RangeError, box.minimumHeight);
}
```

**Result**: The console prints `true 0`: the negative number is rejected, and the value is still the default 0.

## Corresponding Android API

`View.setMinimumHeight(int)` and `getMinimumHeight()`. Java's unit is pixels; here it is dp.

## See also

- [`minimumWidth`](minimumwidth.md): the minimum width
- [`layout`](layout.md): how large the view is in its parent
- [`measure()`](measure.md): measure once under conditions
