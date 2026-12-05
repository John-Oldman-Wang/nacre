---
type: reference
native: "android.widget.LinearLayout#setShowDividers"
---

# `LinearLayout`: `showDividers` property

The **`showDividers`** property decides at which positions the `LinearLayout` draws dividers: at the very front, between children, at the very end.

## Value

An array of strings whose elements are the names below. An empty array draws nothing anywhere.

| Name | Position |
| --- | --- |
| `'beginning'` | Before the first child |
| `'middle'` | Between every two children |
| `'end'` | After the last child |

- Readable: yes. What you read back is a frozen copy of the array you wrote, in the same order.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity.
- Default: `[]`.
- Elements are converted with `String()`.

Invalid values (the whole assignment has no effect, and the value doesn't change):

- One unrecognized name prints a warning: `[Nacre] showDividers has no value "side"; expected one of: beginning / middle / end, ignored`.
- Not an array (writing only `'middle'`, for example) throws `TypeError`: `showDividers: expected an array of names, got "middle"`.

A newly created `LinearLayout` has no divider graphic; this property only decides the positions, and what the divider itself draws needs a graphic to be visible. So after writing it no change can be seen on the screen. **Not verified on a device.**

To draw dividers between children, add a thin view between them; see the second example below.

## Examples

```js
const menu = new LinearLayout();
menu.orientation = 'vertical';
menu.showDividers = ['middle', 'end'];
console.log(menu.showDividers.join(','));
```

**Result**: The console prints `middle,end`.

```js
const menu = new LinearLayout();
menu.orientation = 'vertical';
['New', 'Open', 'Delete'].forEach((label, i) => {
  if (i > 0) {
    const line = new View();
    line.layout = { width: 'matchParent', height: 1, margin: { start: 16 } };
    line.background = new ColorDrawable('#e0e0e0');
    menu.addView(line);
  }
  const item = new TextView();
  item.text = label;
  item.paddingTop = 12;
  item.paddingBottom = 12;
  item.paddingStart = 16;
  menu.addView(item);
});
console.log(menu.children.length);
```

**Effect**: The console prints `5`: three items plus two lines. After `menu` is put into an activity, there is a light gray line 1 dp high between each pair of items, with 16 dp left empty on the left. How it looks on the screen is **not verified on a device**.

## Corresponding Android API

`LinearLayout.setShowDividers(int)` and `getShowDividers()`. Java's bit mask `SHOW_DIVIDER_MIDDLE | SHOW_DIVIDER_END` is written here as the array `['middle', 'end']`, and `SHOW_DIVIDER_NONE` is the empty array.

## See also

- [`dividerPadding`](dividerpadding.md): how much to leave at the two ends of a divider
- [`ColorDrawable`](../color-drawable.md): a solid-color background
