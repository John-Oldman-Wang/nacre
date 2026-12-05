---
type: reference
native: "android.graphics.Typeface#isItalic"
---

# `Typeface`: `isItalic` property

The read-only **`isItalic`** property says whether the typeface is italic.

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- `true`: italic, the characters slant to the right.
- `false`: upright. [`Typeface.DEFAULT`](default.md) is `false`.
- When [`Typeface.create()`](create.md) was given `italic`, what you read is the value given; when it wasn't, it follows the typeface it was based on.
- Whether a typeface read by [`Typeface.createFromAsset()`](createfromasset.md) is italic is decided by the font file.
- A typeface object is immutable, so this value never changes and there is no change notification.

## Examples

```js
const serifItalic = Typeface.create('serif', { italic: true });
console.log(Typeface.DEFAULT.isItalic, serifItalic.isItalic);
```

**Result**: The console prints `false true`.

```js
const italic = Typeface.create(null, { weight: 300, italic: true });
const heavier = Typeface.create(italic, { weight: 900 });
console.log(heavier.isItalic, heavier.weight);
```

**Result**: The console prints `true 900`. Only the weight was changed, and the italic follows `italic`'s.

## Corresponding Android API

`Typeface.isItalic()`.

## See also

- [`weight`](weight.md): the weight
- [`Typeface.create()`](create.md): get an italic typeface
