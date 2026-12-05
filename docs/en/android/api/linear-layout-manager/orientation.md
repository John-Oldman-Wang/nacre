---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#setOrientation"
---

# `LinearLayoutManager`: `orientation` property

The **`orientation`** property says whether the items are arranged in a column or a row, that is, which direction the list scrolls in.

## Value

One of these strings:

| Value | Effect |
| --- | --- |
| `'vertical'` | Items are arranged top to bottom in a column, and the list scrolls up and down |
| `'horizontal'` | Items are arranged one after another in a row, and the list scrolls left and right |

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the value you wrote.
- Default: `'vertical'`.
- When the list using it is in an activity, a change immediately lays it out again in the new direction.
- The row's width and height are written on the row's own [`layout`](../view/layout.md). When laid out horizontally, writing the row's width as `'matchParent'` makes it as wide as the list, and only one item fits on a screen.
- When laid out horizontally, the list's [`horizontalScrollRange`](../recycler-view/horizontalscrollrange.md) is greater than 0 and [`verticalScrollRange`](../recycler-view/verticalscrollrange.md) is 0; when laid out vertically it is the reverse.

### Invalid values

Writing a name that isn't in the table: no exception is thrown, the console prints a warning, and `orientation` keeps its previous value:

```
[Nacre] orientation has no value "diagonal"; expected one of: horizontal / vertical, ignored
```

## Examples

```js
const lm = new LinearLayoutManager();
const list = new RecyclerView();
list.layoutManager = lm;
lm.orientation = 'horizontal';
console.log(lm.orientation);
```

**Result**: The console prints `horizontal`. After `list` is put in an activity, the items are arranged in a row and scroll left and right.

## Corresponding Android API

`LinearLayoutManager.setOrientation(int)` and `getOrientation()`. `RecyclerView.VERTICAL` is written as `'vertical'`, and `RecyclerView.HORIZONTAL` as `'horizontal'`.

## See also

- [`reverseLayout`](reverselayout.md): lay out from the end backward
- [Enums](../enums.md): why writing a wrong name gives a warning
