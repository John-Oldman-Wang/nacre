---
type: reference
native: "android.view.ScaleGestureDetector#ScaleGestureDetector(Context, ScaleGestureDetector.OnScaleGestureListener)"
---

# `ScaleGestureDetector()` constructor

The **`ScaleGestureDetector()`** constructor creates a [`ScaleGestureDetector`](../scale-gesture-detector.md): it isn't attached to any view yet and has no listeners.

## Syntax

```
new ScaleGestureDetector()
```

### Parameters

None. Extra arguments are ignored.

### Return value

A new `ScaleGestureDetector`. [`view`](view.md) is `null`, [`isInProgress`](isinprogress.md) is `null`, and [`isQuickScaleEnabled`](isquickscaleenabled.md) and [`isStylusScaleEnabled`](isstylusscaleenabled.md) are `true`.

### Exceptions

Called as a function, without `new`: throws `TypeError`.

## Description

After it is created, the order of adding listeners and writing `view` doesn't matter. Once the view is put in an activity, the detector starts recognizing scales on that view.

## Examples

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scaleend', () => {
  console.log('Scale ended');
});
scaler.view = area;
console.log(scaler.isInProgress, scaler.isQuickScaleEnabled);
```

**Result**: The console first prints `null true`: `area` hasn't been put in an activity yet, so the detector hasn't started working. After `area` is put in an activity, `Scale ended` is printed each time a scale ends.

## Corresponding Android API

`new ScaleGestureDetector(context, listener)`. In JS you don't pass a `Context` or a listener object: listeners are added with `addEventListener()`, and the detector uses the thresholds of the activity its view is put in.

## See also

- [`view`](view.md)
- [`ScaleGestureDetector`](../scale-gesture-detector.md)
