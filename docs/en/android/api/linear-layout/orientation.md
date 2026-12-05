---
type: reference
native: "android.widget.LinearLayout#setOrientation"
---

# `LinearLayout`: `orientation` property

The **`orientation`** property decides whether the `LinearLayout` lays its children out in a row or in a column.

## Value

| Value | Effect |
| --- | --- |
| `'horizontal'` | A row, in the order of [`children`](../view-group/children.md), from the start side to the end side. Left to right in left-to-right languages |
| `'vertical'` | A column, from top to bottom |

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity.
- Default: `'horizontal'`.
- The value you write is converted with `String()`.

Invalid values: writing an unrecognized name prints a warning to the console, and the value doesn't change. It is checked right away even while the view is free.

```
[Nacre] orientation has no value "diagonal"; expected one of: horizontal / vertical, ignored
```

### The default size of children follows it

When a child's [`layout`](../view/layout.md) doesn't write the width and height, the defaults that `LinearLayout` gives are used, and the defaults depend on the layout direction:

| `orientation` | Width not written | Height not written |
| --- | --- | --- |
| `'horizontal'` | `'wrapContent'` | `'wrapContent'` |
| `'vertical'` | `'matchParent'` | `'wrapContent'` |

When `orientation` is changed with children already in it, children that never wrote a width and height switch to the defaults of the new direction; ones that did write them don't change.

## Examples

```js
const form = new LinearLayout();
form.orientation = 'vertical';
const name = new TextView();
const email = new TextView();
name.text = 'Name';
email.text = 'Email';
form.addView(name);
form.addView(email);
console.log(form.orientation);
```

**Effect**: The console prints `vertical`. After `form` is put into an activity, the two lines of text are stacked, each as wide as `form` and as high as one line of text.

```js
const toolbar = new LinearLayout();
// @ts-expect-error The type check only accepts 'horizontal' and 'vertical'
toolbar.orientation = 'row';
console.log(toolbar.orientation);
```

**Result**: The console first prints a warning `[Nacre] orientation has no value "row"; expected one of: horizontal / vertical, ignored`, and then `horizontal`: the value is still the default.

## Corresponding Android API

`LinearLayout.setOrientation(int)` and `getOrientation()`. Java's constants `LinearLayout.HORIZONTAL` and `LinearLayout.VERTICAL` are written here as `'horizontal'` and `'vertical'`.

## See also

- [`gravity`](gravity.md): which side the children stick to as a whole
- [`View`: `layout`](../view/layout.md): a child's size, weight, and alignment
- [Laying out with layout containers](../../guides/layouts.md)
