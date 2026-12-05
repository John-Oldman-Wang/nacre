---
type: reference
native: "android.graphics.drawable.AnimatedImageDrawable#isRunning"
---

# `AnimatedImageDrawable`: `isRunning` property

The **`isRunning`** read-only property is whether the animated image is playing.

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Right after decoding it is `false`.
- While it plays it is `true`.
- Right after [`stop()`](stop.md) is called it is `false`.
- After the last pass finishes according to [`repeatCount`](repeatcount.md) it is `false`.
- When it changes an event is dispatched: [`animationstart`](animationstart-event.md) at the start and [`animationend`](animationend-event.md) when it stops.

## Examples

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
if (d instanceof AnimatedImageDrawable) {
  console.log(d.isRunning);
  d.stop();
  console.log(d.isRunning);
}
```

**Result**: The console first prints `false`, then `false`. Right after decoding it isn't playing.

## Corresponding Android API

`AnimatedImageDrawable.isRunning()`. Java has a method; here it is a read-only property.

## See also

- [`start()`](start.md), [`stop()`](stop.md)
- [`animationstart`](animationstart-event.md), [`animationend`](animationend-event.md)
