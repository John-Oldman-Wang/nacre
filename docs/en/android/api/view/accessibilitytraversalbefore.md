---
type: reference
native: "android.view.View#setAccessibilityTraversalBefore"
---

# `View`: `accessibilityTraversalBefore` property

The **`accessibilityTraversalBefore`** property adjusts the screen reader's (TalkBack's) **reading order**: the screen reader reads this view first, then the view it points to.

By default the screen reader orders views by their position on the screen. Where ordering by position gets it wrong, such as a two-column layout or views stacked on top of each other, use this and [`accessibilityTraversalAfter`](accessibilitytraversalafter.md) to change it.

## Value

A view, or `null`.

- Readable: yes. What you read back is the view object you wrote.
- Writable: yes. It can be written while the view is free, and the view pointed to can also be free.
- Default: `null`, the default order.
- It takes effect only when both views are in the same activity. When the view pointed to isn't in this activity, it doesn't report an error and has no effect.
- The actual order the screen reader uses is **not verified on a device**.

### Invalid values

When it is neither a view nor `null`, it throws `TypeError` and the value doesn't change, for example `accessibilityTraversalBefore: expected a View or null, got 3`. `undefined` gives `null`.

## Examples

```js
const title = new TextView();
title.text = 'Account balance';
const amount = new TextView();
amount.text = '$ 3,200.00';
title.accessibilityTraversalBefore = amount;
console.log(title.accessibilityTraversalBefore === amount);
```

**Result**: The console prints `true`. After the two views are put in the same activity, the screen reader says "Account balance" first, then "$ 3,200.00" right after. The order it speaks in is **not verified on a device**.

## Corresponding Android API

`View.setAccessibilityTraversalBefore(int)` and `getAccessibilityTraversalBefore()`. Java takes the id of another view; here it takes the view directly.

## See also

- [`accessibilityTraversalAfter`](accessibilitytraversalafter.md): the opposite direction
- [Make the screen reader read your interface correctly](../../guides/accessibility.md)
