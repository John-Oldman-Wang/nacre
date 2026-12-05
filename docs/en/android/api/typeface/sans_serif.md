---
type: reference
native: "android.graphics.Typeface#SANS_SERIF"
---

# `Typeface.SANS_SERIF` static property

The **`Typeface.SANS_SERIF`** static property is the system's sans-serif typeface, regular weight, not italic. In a sans-serif typeface the ends of the strokes have no decorative small projections, and the stroke weight is even.

## Value

A [`Typeface`](../typeface.md).

- Readable: yes. Each read returns the same object.
- Writable: no. Assigning to it throws `TypeError`.
- It is the same object as [`Typeface.DEFAULT`](default.md): `Typeface.SANS_SERIF === Typeface.DEFAULT` is `true`. So `weight` is `400` and `isItalic` is `false`.
- It doesn't change while the app runs, and there is no change notification.

## Examples

```js
const label = new TextView();
label.typeface = Typeface.SANS_SERIF;
console.log(label.typeface === Typeface.DEFAULT);
```

**Result**: The console prints `true`.

## Corresponding Android API

`Typeface.SANS_SERIF`.

## See also

- [`Typeface.create()`](create.md): `Typeface.create('sans-serif')` gets this font family by name
- [`Typeface.SERIF`](serif.md), [`Typeface.MONOSPACE`](monospace.md): the other two system typefaces
