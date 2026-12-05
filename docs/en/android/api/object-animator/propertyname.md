---
type: reference
native: "android.animation.ObjectAnimator#setPropertyName"
---

# `ObjectAnimator`: `propertyName` property

The **`propertyName`** property is the name of the property of the target view that the animation changes.

## Value

One of these strings:

| Value | What it changes | Unit |
| --- | --- | --- |
| `'alpha'` | [`alpha`](../view/alpha.md): opacity | A ratio from 0 to 1 |
| `'translationX'` | [`translationX`](../view/translationx.md): translation to the right | dp |
| `'translationY'` | [`translationY`](../view/translationy.md): translation downward | dp |
| `'translationZ'` | [`translationZ`](../view/translationz.md): lift on top of `elevation` | dp |
| `'scaleX'` | [`scaleX`](../view/scalex.md): horizontal scale | A multiplier |
| `'scaleY'` | [`scaleY`](../view/scaley.md): vertical scale | A multiplier |
| `'rotation'` | [`rotation`](../view/rotation.md): clockwise rotation in the screen plane | Degrees |
| `'rotationX'` | [`rotationX`](../view/rotationx.md): rotation around the horizontal axis | Degrees |
| `'rotationY'` | [`rotationY`](../view/rotationy.md): rotation around the vertical axis | Degrees |
| `'elevation'` | [`elevation`](../view/elevation.md): height above the parent view, with a shadow | dp |
| `'scrollX'` | [`scrollX`](../view/scrollx.md): horizontal scroll position | dp |
| `'scrollY'` | [`scrollY`](../view/scrolly.md): vertical scroll position | dp |

- Readable: yes.
- Writable: yes. It can be written at any time. After changing the property, the next play changes the new property.
- Default: none; it must be given when constructing.
- `scrollX` and `scrollY` are rounded to whole pixels on every frame.

### Invalid values

Writing a name that isn't in the table doesn't throw. The console prints a warning and the value doesn't change:

```
[Nacre] propertyName has no value "nope"; expected one of: alpha / translationX / translationY / translationZ / scaleX / scaleY / rotation / rotationX / rotationY / elevation / scrollX / scrollY, ignored
```

A wrong `options.propertyName` in the constructor throws `TypeError`.

When you change it to `'alpha'`, the existing `values` are not checked; if `values` has a number outside 0 to 1 when playback starts, `start()` throws `RangeError`.

## Examples

```js
const box = new TextView();
const move = new ObjectAnimator({ target: box, propertyName: 'translationX', values: [0, 24] });
move.propertyName = 'translationY';
console.log(move.propertyName);
```

**Result**: The console prints `translationY`. After `box` is put in an activity and `move.start()` is called, `box` moves down 24 dp and its horizontal position doesn't change.

## Corresponding Android API

`ObjectAnimator.setPropertyName(String)` and `getPropertyName()`, or `setProperty(View.TRANSLATION_X)`. Java looks up any property that has a setter by name; JS only recognizes the table above.

## See also

- [`values`](values.md): in this property's unit
