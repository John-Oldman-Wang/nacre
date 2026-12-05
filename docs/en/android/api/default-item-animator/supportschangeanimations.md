---
type: reference
native: "androidx.recyclerview.widget.SimpleItemAnimator#setSupportsChangeAnimations"
---

# `DefaultItemAnimator`: `supportsChangeAnimations` property

The **`supportsChangeAnimations`** property says whether the old row and the new row cross-fade when an item's id is unchanged but its `viewType` changed.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the value you wrote. The value is converted by truthiness when written.
- Default: `true`.
- `true`: the old row fades out and the new row fades in, at the same time, using the duration of [`changeDuration`](changeduration.md).
- `false`: the old row disappears directly, and the new row fades in with the animation for "an added item", using the duration of [`addDuration`](addduration.md).
- It only affects items whose `viewType` changed. [`rebindItems()`](../recycler-view/rebinditems.md) fills again in the existing row and plays no animation whatever this property is.
- When the list using it is in an activity, a change takes effect immediately.

On a Pixel 6 (Android 17), with all four durations slowed to 5 times the default: with it on, the cross-fade took a little over a second; after turning it off, the old row disappeared directly and the new row faded in over about 0.4 seconds.

### Invalid values

No error. Any value is converted by truthiness.

## Examples

```js
const list = new RecyclerView();
list.items = [{ id: 'a', viewType: 'collapsed' }];
const animator = list.itemAnimator;
if (animator !== null) animator.supportsChangeAnimations = false;
list.items = [{ id: 'a', viewType: 'expanded' }];
```

**Effect**: After the list is put in an activity, when `a` changes from a row of the `collapsed` kind to a row of the `expanded` kind, the old row disappears directly and the new row fades in.

## Corresponding Android API

`SimpleItemAnimator.setSupportsChangeAnimations(boolean)` and `getSupportsChangeAnimations()`. `DefaultItemAnimator` is a subclass of `SimpleItemAnimator`.

## See also

- [`changeDuration`](changeduration.md): how long the cross-fade takes
- [`items`](../recycler-view/items.md): how an item whose `viewType` changed is updated
