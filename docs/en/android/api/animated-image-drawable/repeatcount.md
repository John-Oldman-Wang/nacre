---
type: reference
native: "android.graphics.drawable.AnimatedImageDrawable#setRepeatCount"
---

# `AnimatedImageDrawable`: `repeatCount` property

The **`repeatCount`** property is how many more times the animated image repeats after the first pass, or `'infinite'`: loop forever.

## Value

An integer 0 or greater, or the string `'infinite'`.

- Readable: yes.
- Writable: yes.
- Default: the count written in the animated image file. For a GIF whose file says to loop forever, you read `'infinite'`.
- `0`: plays once. `2`: plays three times in all.
- `'infinite'`: loops forever, until [`stop()`](stop.md) is called.
- When the last pass finishes the animated image stops, [`animationend`](animationend-event.md) is dispatched, and [`isRunning`](isrunning.md) becomes `false`.
- It changes only when JS writes it, so there is no change notification.

### Invalid values

- A negative number: throws `RangeError`, for example `repeatCount: expected an integer not less than 0, got -5`.
- Not a finite number (`NaN`, a plain object): throws `TypeError`, for example `repeatCount: expected a finite number, got Object`.
- For strings only `'infinite'` is recognized: any other string (including a number written as a string such as `'3'`) doesn't throw; the console prints a warning and the value stays, for example `[Nacre] repeatCount has no value "forever"; expected one of: infinite, ignored`.
- After a throw the value doesn't change. A fraction has its fractional part dropped; `null` gives 0, as `Number(null)` does.

## Examples

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
if (d instanceof AnimatedImageDrawable) {
  console.log(d.repeatCount);
  d.repeatCount = 2;
  console.log(d.repeatCount);
}
```

**Result**: When `assets/images/spin.gif` is a GIF that loops forever, the console first prints `infinite`, then `2`.

## Corresponding Android API

`AnimatedImageDrawable.setRepeatCount(int)` and `getRepeatCount()`. Java's `AnimatedImageDrawable.REPEAT_INFINITE` (-1) is written `'infinite'`; writing -1 throws `RangeError`.

## See also

- [`start()`](start.md): starts playing
- [`animationend`](animationend-event.md): dispatched when it finishes playing
