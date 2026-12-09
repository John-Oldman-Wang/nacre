---
type: reference
native: "-[UICubicTimingParameters initWithControlPoint1:controlPoint2:]"
---

# `UICubicTimingParameters()` constructor

The **`UICubicTimingParameters()`** constructor creates a timing curve.

## Syntax

```
new UICubicTimingParameters()
new UICubicTimingParameters({ animationCurve })
new UICubicTimingParameters({ controlPoint1, controlPoint2 })
```

### Parameters

Pick one of the two ways. When neither is given, it is the system's default curve: control points of about (0.25, 0.1) and (0.25, 1), [`animationCurve`](animationcurve.md) `null`, and [`timingCurveType`](timingcurvetype.md) `'builtin'` (measured).

**`options.animationCurve`**

One of the four built-in curves:

| Value | Effect |
| --- | --- |
| `'easeInOut'` | Slow at the start and end, fast in the middle |
| `'easeIn'` | Slow at the start, then speeds up |
| `'easeOut'` | Fast at the start, slows down at the end |
| `'linear'` | Constant speed throughout |

**`options.controlPoint1`**, **`options.controlPoint2`**

The two control points of a cubic Bézier curve, each a [`CGPoint`](../cg-point.md) or a plain object with all the fields. The curve goes from (0, 0) to (1, 1). Both must be given together.

### Return value

The new `UICubicTimingParameters`.

### Exceptions

**`TypeError`**

| Situation | Error |
| --- | --- |
| `animationCurve` is unrecognized | `animationCurve has no value "bounce"; expected one of: …`, followed by all the values (measured) |
| Both ways are given | `UICubicTimingParameters: give the curve one way only, got animationCurve and controlPoint1/controlPoint2` (measured) |
| Only one control point is given | `UICubicTimingParameters: controlPoint1, controlPoint2 go together; controlPoint2 is missing` (measured) |
| A control point isn't a point | `controlPoint1 needs an object with all of: x, y` (measured) |

## Examples

```js
const easeIn = new UICubicTimingParameters({ animationCurve: 'easeIn' });
const custom = new UICubicTimingParameters({
  controlPoint1: { x: 0.25, y: 0.5 },
  controlPoint2: new CGPoint(0.75, 1),
});
console.log(easeIn.animationCurve, String(custom.controlPoint1));
```

**Result**: Prints `easeIn CGPoint(0.25, 0.5)`.

## Corresponding iOS API

`-[UICubicTimingParameters init]`, `-[UICubicTimingParameters initWithAnimationCurve:]`, and `-[UICubicTimingParameters initWithControlPoint1:controlPoint2:]` are a single constructor in JS, told apart by which option is given.

## See also

- [`UIViewPropertyAnimator()`](../ui-view-property-animator/constructor.md): the constructor also accepts `curve` or control points directly
