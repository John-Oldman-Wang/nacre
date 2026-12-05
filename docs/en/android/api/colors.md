---
type: concept
---

# Colors

In Nacre's Android API, colors are always written as strings, in the same format as CSS hex and `rgb()`:

```js
const label = new TextView();
label.textColor = '#3366cc';
label.highlightColor = 'rgba(51, 102, 204, 0.3)';
console.log(label.textColor);
```

**Result**: The console prints `#3366cc`.

Text colors, background colors, border colors, shadow colors, and gradient colors all use this format. Which properties accept a color is written on their own member pages.

## What you can write

| Format | Example | Description |
| --- | --- | --- |
| `#rgb` | `'#f00'` | One hex digit per component |
| `#rgba` | `'#f008'` | The last digit is the opacity |
| `#rrggbb` | `'#ff0000'` | Two hex digits per component |
| `#rrggbbaa` | `'#ff000080'` | The last two digits are the opacity: `00` is fully transparent, `ff` is opaque |
| `rgb()` / `rgba()` | `'rgb(0, 128, 255)'`, `'rgba(0,0,0,0.5)'` | Components are numbers from 0 to 255 or percentages; the opacity is a number from 0 to 1 or a percentage |
| Space-separated `rgb()` | `'rgb(0 0 0 / 50%)'` | After the slash is the opacity |
| `transparent` | `'transparent'` | Fully transparent |

- Letters are case-insensitive, and surrounding spaces don't matter: `'#F00'`, `'RGB(1, 2, 3)'`, and `'  #abcdef  '` all work.
- Components outside the range are clamped into the range by CSS rules: `'rgb(300, -5, 0)'` is drawn as `rgb(255, 0, 0)`.

> **Note**: In 8-digit hex the opacity comes **last**, as in CSS, which is the opposite of Java's `Color.parseColor()` (its opacity comes first, `#AARRGGBB`). Copying `'#80FF0000'` from Android code gives you a different color.

Color names (`'red'`) and `hsl()` aren't supported.

## What you read back is the string you wrote

A color property reads back exactly the string you wrote, with spaces and case unchanged:

```js
const label = new TextView();
label.textColor = 'RGB(1, 2, 3)';
console.log(label.textColor);
```

**Result**: The console prints `RGB(1, 2, 3)`.

A color property that was never written reads as its default, and the default is written as `'#rrggbb'` or `'#rrggbbaa'`; for example, `TextView`'s `textColor` defaults to `'#000000de'`.

## What happens when you write something wrong

**Properties**: No exception is thrown. The console prints a warning, and the property keeps its previous color:

```js
const label = new TextView();
label.textColor = '#123456';
label.textColor = '#GGG';
console.log(label.textColor);
```

**Result**

- The console first prints the warning: `[Nacre] textColor: "#GGG" is not a valid color, ignored`. The warning starts with the property name.
- Then it prints `#123456`.

`'red'`, `'#12345'`, `'rgb(1, 2)'`, an empty string, `null`, and a number are also wrong, and are handled the same way.

**Constructor arguments**: `TypeError` is thrown. For example, `new ColorDrawable('#GGG')`.

## Dark mode

Colors are fixed values and don't change automatically with the system's dark mode. To change colors along with dark mode, read the activity configuration's [`isNightModeActive`](configuration/isnightmodeactive.md) and set the colors again in the activity's [`configurationchange`](activity/configurationchange-event.md) event.

## Comparison with Android's native style

| Java | JS |
| --- | --- |
| `tv.setTextColor(Color.parseColor("#3366CC"))` | `tv.textColor = '#3366CC'` |
| `tv.setTextColor(Color.argb(128, 255, 0, 0))` | `tv.textColor = '#ff000080'` or `'rgba(255, 0, 0, 0.5)'` |
| `Color.TRANSPARENT` | `'transparent'` |
| `view.setBackgroundColor(Color.RED)` | `view.background = new ColorDrawable('#ff0000')` |

## See also

- [`ColorDrawable`](color-drawable.md): a background filled with one color
- [`GradientDrawable`](gradient-drawable.md): rounded corners, borders, and gradients
- [Setting backgrounds, rounded corners, borders, and shadows](../guides/appearance.md)
