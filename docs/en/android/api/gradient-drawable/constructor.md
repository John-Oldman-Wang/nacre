---
type: reference
native: "android.graphics.drawable.GradientDrawable#GradientDrawable()"
---

# `GradientDrawable()` constructor

The **`GradientDrawable()`** constructor creates a [`GradientDrawable`](../gradient-drawable.md): a rectangle with no fill, no rounded corners and no border.

## Syntax

```
new GradientDrawable()
```

### Parameters

None. Extra arguments are ignored: `new GradientDrawable('leftRight', ['#000', '#fff'])` is the same as `new GradientDrawable()`, with the direction and colors at their defaults.

### Return value

A new `GradientDrawable` with every property at its default:

| Property | Default |
| --- | --- |
| `shape` | `'rectangle'` |
| `color`, `colors` | `null` |
| `gradientType` | `'linearGradient'` |
| `orientation` | `'topBottom'` |
| `gradientCenterX`, `gradientCenterY` | `0.5` |
| `gradientRadius` | `null` |
| `cornerRadius` | `0` |
| `cornerRadii` | `null` |
| `innerRadius`, `thickness` | `null` |
| `innerRadiusRatio` | `3` |
| `thicknessRatio` | `9` |
| `useLevel` | `false` |
| `intrinsicWidth`, `intrinsicHeight` | `null` |
| `strokeWidth`, `strokeDashWidth`, `strokeDashGap` | `0` |
| `strokeColor` | `'#000000'` |
| `alpha` | `1` |

### Exceptions

None.

## Examples

```js
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.cornerRadius = 12;
console.log(bg.shape, bg.cornerRadius);
```

**Result**: The console prints `rectangle 12`.

## Corresponding Android API

`new GradientDrawable()`. Java's `GradientDrawable(Orientation, int[])` is written here as setting [`orientation`](orientation.md) and [`colors`](colors.md) after creating it.

## See also

- [`GradientDrawable`](../gradient-drawable.md): all properties
