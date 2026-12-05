---
type: reference
native: "android.graphics.drawable.AnimatedImageDrawable#start"
---

# `AnimatedImageDrawable`: `start()` method

The **`start()`** method makes the animated image start playing.

## Syntax

```
start()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None. Calling it when the animated image hasn't been written to any view doesn't throw either.

## Description

- When playing starts, [`animationstart`](animationstart-event.md) is dispatched and [`isRunning`](isrunning.md) becomes `true`.
- After it finishes according to [`repeatCount`](repeatcount.md) it stops by itself and [`animationend`](animationend-event.md) is dispatched.
- The animated image has to be drawn on the screen for you to see it move: you can call it after writing it to a view that is on an activity, or call it first and write it later.
- When the same animated image is used on several views, one call to `start()` makes all the views play together.
- Right after decoding the animated image isn't playing and `isRunning` is `false`; you have to call `start()`.

## Examples

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
if (d instanceof AnimatedImageDrawable) {
  d.repeatCount = 0;
  d.addEventListener('animationstart', () => console.log('Started'));
  d.addEventListener('animationend', () => console.log('Ended'));
  const view = new ImageView();
  view.drawable = d;
  d.start();
}
```

**Effect**: After `view` is put in an activity, the animated image plays once; the console first prints `Started`, and when it finishes playing it prints `Ended`.

## Corresponding Android API

`AnimatedImageDrawable.start()`.

## See also

- [`stop()`](stop.md): stops playing
- [`repeatCount`](repeatcount.md): how many times to play
- [`animationstart`](animationstart-event.md)
