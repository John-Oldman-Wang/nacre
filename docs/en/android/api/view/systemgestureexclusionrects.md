---
type: reference
native: "android.view.View#setSystemGestureExclusionRects"
---

# `View`: `systemGestureExclusionRects` property

The **`systemGestureExclusionRects`** property is a set of rectangles in the view: when a swipe in from the left or right edge of the screen starts inside one of them, the swipe goes to the view instead of being taken as the system's back gesture. Use it for sliders against the screen edge, carousels swiped sideways, and drawing canvases.

## Value

An array whose items are rectangles `{ x, y, width, height }`, in [dp](../units.md), relative to the view's top-left corner.

**`x`**, **`y`**

Numbers, the position of the rectangle's top-left corner. They can be negative and fractional.

**`width`**, **`height`**

Numbers, the rectangle's width and height. They can't be negative.

- Readable: yes. What you read back is a frozen array whose rectangles are frozen objects too, holding the four numbers you wrote. Changing the original array after writing doesn't change the property.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put in an activity.
- Default: `[]`, the system's back gesture isn't held off.
- Write `[]` to remove them.
- Only JS changes it, so there is no change event.
- The rectangles are fixed numbers and don't follow the view when its size changes. To cover the whole view, rewrite it from [`frame`](frame.md) in [`layoutchange`](layoutchange-event.md).
- It only matters when the phone uses gesture navigation. With three-button navigation, swiping in from the edge isn't back in the first place.
- On each edge of the screen the system gives way for at most 200 dp of height; anything beyond that has no effect.
- Whether the system actually gives up the back gesture is **not verified on a device**.

### Invalid values

It throws, and the value doesn't change:

- Not an array: throws `TypeError`; writing a single rectangle, for example, gives `systemGestureExclusionRects: expected an array of { x, y, width, height }, got Object`. `null` is this case too; write `[]` to clear it.
- An item isn't an object: throws `TypeError`, for example `systemGestureExclusionRects[0]: expected an object { x, y, width, height }, got 5`.
- A rectangle is missing a key: throws `TypeError`, for example `systemGestureExclusionRects[0]: height is required`.
- A key isn't a finite number: throws `TypeError`, for example `systemGestureExclusionRects[0].x: expected a finite number, got "a"`. A number in a string is converted as usual: `'40'` gives 40.
- A width or height is negative: throws `RangeError`, for example `systemGestureExclusionRects[0]: width -1 is negative`.

## Examples

```js
const slider = new View();
slider.systemGestureExclusionRects = [{ x: 0, y: 0, width: 48, height: 48 }];
console.log(JSON.stringify(slider.systemGestureExclusionRects));
```

**Result**: The console prints `[{"x":0,"y":0,"width":48,"height":48}]`.

```js
const carousel = new FrameLayout();
carousel.layout = { width: 'matchParent', height: 180 };
carousel.addEventListener('layoutchange', () => {
  const frame = carousel.frame;
  if (frame === null) return;
  carousel.systemGestureExclusionRects = [{ x: 0, y: 0, width: frame.width, height: frame.height }];
});
```

**Effect**: Once `carousel` is in an activity and laid out, the whole of it holds off the back gesture: with gesture navigation, a swipe in from the screen edge over it goes to `carousel` and doesn't go back. 180 dp is within the 200 dp limit per edge. **Not verified on a device.**

## Corresponding Android API

`View.setSystemGestureExclusionRects(List<Rect>)` and `getSystemGestureExclusionRects()`. Java's `Rect` is four edges, left, top, right and bottom, in pixels; here it is `{ x, y, width, height }` in dp.

## See also

- [Handling the back button and the back gesture](../../guides/back.md)
- [`layoutchange` event](layoutchange-event.md), [`frame`](frame.md): the view's size after layout
- [Units](../units.md): dp
