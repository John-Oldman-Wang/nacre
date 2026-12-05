---
type: reference
native: "android.graphics.Typeface#DEFAULT"
---

# `Typeface.DEFAULT` static property

The **`Typeface.DEFAULT`** static property is the system's default typeface: the regular weight of the default font family, not italic.

## Value

A [`Typeface`](../typeface.md).

- Readable: yes. Each read returns the same object.
- Writable: no. Assigning to it throws `TypeError`.
- [`weight`](weight.md) is `400`, and [`isItalic`](isitalic.md) is `false`.
- It is the same object as [`Typeface.SANS_SERIF`](sans_serif.md): `Typeface.DEFAULT === Typeface.SANS_SERIF` is `true`.
- It is the [`typeface`](../text-view/typeface.md) of a [`TextView`](../text-view.md) when that hasn't been written.
- It doesn't change while the app runs, and there is no change notification.

## Examples

```js
const label = new TextView();
console.log(label.typeface === Typeface.DEFAULT, Typeface.DEFAULT.weight);
```

**Result**: The console prints `true 400`.

```js
const bold = Typeface.create(Typeface.DEFAULT, { weight: 700 });
console.log(bold.weight, bold.isItalic);
```

**Result**: The console prints `700 false`. `bold` is the bold of the default font family.

## Corresponding Android API

`Typeface.DEFAULT`.

## See also

- [`Typeface.create()`](create.md): change the weight or italic based on it
- [`TextView`: `typeface`](../text-view/typeface.md)
