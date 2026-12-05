---
type: reference
native: "android.graphics.Typeface#getWeight"
---

# `Typeface`: `weight` property

The read-only **`weight`** property is the weight of the typeface, an integer from 1 to 1000; the larger the number, the bolder.

## Value

A number, an integer from 1 to 1000. 400 is regular and 700 is bold.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- [`Typeface.DEFAULT`](default.md) is `400`.
- When [`Typeface.create()`](create.md) was given `weight`, what you read is the number given; when it wasn't, it follows the typeface it was based on.
- For a typeface read by [`Typeface.createFromAsset()`](createfromasset.md), the weight is decided by the font file.
- A typeface object is immutable, so this value never changes and there is no change notification.

## Examples

```js
const light = Typeface.create(null, { weight: 300 });
console.log(Typeface.DEFAULT.weight, light.weight);
```

**Result**: The console prints `400 300`.

```js
const label = new TextView();
const tf = label.typeface;
if (tf !== null) {
  label.typeface = Typeface.create(tf, { weight: tf.weight + 300 });
}
console.log(label.typeface?.weight);
```

**Result**: The console prints `700`. `label` was using `Typeface.DEFAULT`, and the weight is its 400 plus 300.

## Corresponding Android API

`Typeface.getWeight()`.

## See also

- [`Typeface`](../typeface.md#weight): the values for weight
- [`isItalic`](isitalic.md): whether it is italic
- [`Typeface.create()`](create.md): get a typeface of a given weight
