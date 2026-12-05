---
type: reference
native: "android.view.GestureDetector#GestureDetector(Context, GestureDetector.OnGestureListener)"
---

# `GestureDetector()` constructor

The **`GestureDetector()`** constructor creates a [`GestureDetector`](../gesture-detector.md): it isn't attached to any view yet and has no listeners.

## Syntax

```
new GestureDetector()
```

### Parameters

None. Extra arguments are ignored.

### Return value

A new `GestureDetector`. [`view`](view.md) is `null` and [`isLongpressEnabled`](islongpressenabled.md) is `true`.

### Exceptions

Called as a function, without `new`: throws `TypeError`.

## Description

After it is created, the order of adding listeners and writing `view` doesn't matter. Once the view is put in an activity, the detector starts recognizing gestures on that view.

A JS class can extend `GestureDetector`, and `new` on the subclass gives a working detector too.

## Examples

```js
const card = new TextView();
card.text = 'Hold me';
const detector = new GestureDetector();
detector.addEventListener('longpress', () => {
  console.log('Long press');
});
detector.view = card;
console.log(detector.view === card, detector.isLongpressEnabled);
```

**Result**: The console first prints `true true`. After `card` is put in an activity, holding a finger still on it for [`ViewConfiguration.longPressTimeout`](../view-configuration/longpresstimeout.md) (400 milliseconds on a Pixel 6) prints `Long press` in the console.

## Corresponding Android API

`new GestureDetector(context, listener)`. In JS you don't pass a `Context` or a listener object: listeners are added with `addEventListener()`, and the detector uses the thresholds of the activity its view is put in.

## See also

- [`view`](view.md): attach to a view
- [`GestureDetector`](../gesture-detector.md): which events there are
