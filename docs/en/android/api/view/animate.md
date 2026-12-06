---
type: reference
native: "android.view.View#animate"
---

# `View`: `animate()` method

The **`animate()`** method makes several properties of a view change continuously from their current values to the given values over a period of time. It returns a `Promise`: fulfilled with `true` when the animation runs to the end, fulfilled with `false` when it is interrupted.

## Syntax

```
animate(to)
animate(to, { duration, delay, interpolator, signal })
```

### Parameters

**`to`**

An object that lists the properties to animate and their end values. Write only the ones to animate; properties you don't write stay as they are. The properties you can write:

| Key | What it is | Unit |
| --- | --- | --- |
| `alpha` | [Opacity](alpha.md), 0 to 1 | Ratio |
| `translationX`, `translationY` | Translation [to the right](translationx.md) and [downward](translationy.md) | dp |
| `translationZ` | [Additional lift](translationz.md) on top of `elevation` | dp |
| `scaleX`, `scaleY` | Scaling [horizontally](scalex.md) and [vertically](scaley.md) | Factor |
| `rotation` | [Clockwise rotation](rotation.md) in the screen plane | Degrees |
| `rotationX`, `rotationY` | Rotation around the [horizontal axis](rotationx.md) and the [vertical axis](rotationy.md) | Degrees |

Each value is converted with `Number()`. Keys that aren't in the table are ignored, with no error. When none of the keys can be animated, the `Promise` is fulfilled with `true` immediately.

**`options.duration`**

How long the animation takes, in milliseconds, not less than 0. When omitted, it is `300`. Writing 0 goes to the end value right away.

**`options.delay`**

How long to wait before starting, in milliseconds, not less than 0. When omitted, it is `0`. The properties don't change during the wait.

**`options.interpolator`**

The speed curve: an [interpolator](../base-interpolator.md) or `null`. When omitted or `null`, it is Android's default curve: speeding up first, then slowing down. For a constant speed, write `new LinearInterpolator()`.

**`options.signal`**

An [`AbortSignal`](../../../api/abort-signal.md). When it is aborted, the animation stops where it is and the `Promise` is fulfilled with `false`. If it is already aborted at the time of the call, the animation doesn't start and the `Promise` is fulfilled with `false` immediately.

### Return value

A `Promise<boolean>`:

- Fulfilled with `true`: the animation ran to the end, and the properties in `to` all reached their end values.
- Fulfilled with `false`: the animation was interrupted, and the properties stay at the values they had at that moment. For the cases of interruption, see the [Description](#description) below.

### Exceptions

It doesn't throw directly. On an error it returns a rejected `Promise`, and none of the properties change. The arguments are checked first, then whether the view is in an activity.

**`DOMException`** (`InvalidStateError`)

- The view is free and not in any activity: `Failed to execute 'animate': the view is not attached to an activity`.

**`TypeError`**

- No argument: `Failed to execute 'animate': 1 argument required, but only 0 present.`
- `to` is not an object: `Failed to execute 'animate' on 'View': parameter 1 is not of type 'object'.`
- A value in `to` is not a finite number: for example `Failed to execute 'animate' on 'View': alpha: expected a finite number, got "x"`.
- The options are not an object: `Failed to execute 'animate' on 'View': parameter 2 is not of type 'object'.`
- `interpolator` is not an interpolator: `Failed to execute 'animate' on 'View': interpolator: expected a BaseInterpolator, got Object`.
- `signal` is not an `AbortSignal`: `Failed to execute 'animate' on 'View': signal: expected an AbortSignal, got Object`.

**`RangeError`**

- `alpha` is not between 0 and 1: `Failed to execute 'animate' on 'View': alpha: expected a number between 0 and 1, got 2`.
- `duration` or `delay` is negative: for example `Failed to execute 'animate' on 'View': duration: expected a number not less than 0, got -1`.

## Description

**The start value** is the value of the property when the animation actually starts (after the `delay` has passed).

**Reading a property during the animation** gives the intermediate value on screen at that moment; for example, `view.translationY` reads a number between 0 and the end value.

**When it finishes**, if the curve ends at `1` (the default curve and most interpolators), the property reads the exact number written in `to` in JS (write `alpha: 0.3`, and it reads back `0.3` with no floating-point error). For curves whose value at progress `1` is not `1` (such as [`CycleInterpolator`](../cycle-interpolator.md)), the property stays at where the curve ends rather than jumping to the target value.

**Being interrupted** happens in three cases. In all of them the `Promise` is fulfilled with `false`, and the properties stay at the values they had at that moment:

- **`animate()` is called again on the same property.** The later call takes over that property. The earlier call counts as interrupted only when all of its properties have been taken over; when only some are taken over, it goes on to run the rest of the properties and is still fulfilled with `true`.
- **The `signal` is aborted.**
- **The view leaves the activity**: it is removed from the tree, the activity's [`contentView`](../activity/contentview.md) is replaced, or the activity is destroyed. The properties keep the values they had at the moment of leaving in JS, and they are still those values when the view is put back in an activity.

**The system turned animations off**: when [`application.animatorDurationScale`](../application/animatordurationscale.md) is 0, the animation ends as soon as it starts, the properties reach the end values, and the `Promise` is fulfilled with `true`. When the scale is not 1, the actual duration is `duration` multiplied by the scale.

`animate()` runs only once. To play repeatedly, repeat forever, pause, or jump to a moment, use [`ObjectAnimator`](../object-animator.md); to animate something else (text, a color), use [`ValueAnimator`](../value-animator.md).

## Examples

### Fade in and move up

```js
application.addEventListener('activitycreate', async (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingTop = 120;
  const title = new TextView();
  title.text = 'Welcome back';
  title.textSize = 28;
  title.alpha = 0;
  title.translationY = 24;
  root.addView(title);
  e.activity.contentView = root;

  const finished = await title.animate({ alpha: 1, translationY: 0 }, { duration: 400 });
  console.log(finished, title.alpha, title.translationY);
});
```

**Effect**

- After the activity appears, "Welcome back" fades in and moves up from 24 dp below into its position, taking 0.4 seconds.
- When it finishes, the console prints `true 1 0`.

### Taken over by a later animation

```js
application.addEventListener('activitycreate', async (e) => {
  const box = new TextView();
  box.text = 'Box';
  e.activity.contentView = box;

  const first = box.animate({ translationX: 200 }, { duration: 1000 });
  await new Promise((resolve) => setTimeout(resolve, 100));
  const second = box.animate({ translationX: 0 }, { duration: 100 });
  console.log(await first, await second, box.translationX);
});
```

**Result**: The console prints `false true 0`. The first animation ran for 0.1 seconds, then `translationX` was taken over by the second, so the first is fulfilled with `false`; the second sends `box` back to 0 and is fulfilled with `true`.

### Stop partway with `signal`

```js
application.addEventListener('activitycreate', async (e) => {
  const icon = new TextView();
  icon.text = '↻';
  icon.textSize = 40;
  e.activity.contentView = icon;

  const controller = new AbortController();
  setTimeout(() => { controller.abort(); }, 200);
  const finished = await icon.animate({ rotation: 90 }, { duration: 1000, signal: controller.signal });
  console.log(finished, icon.rotation);
});
```

**Result**: The console prints `false` and an angle between 0 and 90. The icon stays at that angle.

## Corresponding Android API

The `ViewPropertyAnimator` returned by `View.animate()`:

| Java | JS |
| --- | --- |
| `v.animate().alpha(1f).translationY(0f)` | `v.animate({ alpha: 1, translationY: 0 })`, lengths in dp |
| `.setDuration(400)` | `{ duration: 400 }` |
| `.setStartDelay(100)` | `{ delay: 100 }` |
| `.setInterpolator(new LinearInterpolator())` | `{ interpolator: new LinearInterpolator() }` |
| `.withEndAction(() -> …)` | The code after `await v.animate(…)`, or `.then()` |
| `v.animate().cancel()` | Abort the `signal` |

In JS, each call is an independent animation with its own result. When `interpolator` is `null`, the curve speeds up and then slows down; it is not constant speed.

## See also

- [`ObjectAnimator`](../object-animator.md): a view animation that can play repeatedly
- [`BaseInterpolator`](../base-interpolator.md): speed curves
- [`AbortController`](../../../api/abort-controller.md): aborting
- [Making views move](../../guides/animation.md)
