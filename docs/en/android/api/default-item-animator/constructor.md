---
type: reference
native: "androidx.recyclerview.widget.DefaultItemAnimator#DefaultItemAnimator()"
---

# `DefaultItemAnimator()` constructor

The **`DefaultItemAnimator()`** constructor creates a [`DefaultItemAnimator`](../default-item-animator.md): the animations played when items in a list are added, removed, or moved.

## Syntax

```
new DefaultItemAnimator()
```

### Parameters

None. Extra arguments are ignored.

### Return value

A new `DefaultItemAnimator`. The durations are all at their defaults: `addDuration` and `removeDuration` are 120 milliseconds, `moveDuration` and `changeDuration` are 250 milliseconds; `supportsChangeAnimations` is `true`.

### Exceptions

None.

## Description

Every list starts with a `DefaultItemAnimator` of its own. If you only want to change the durations, change the one you read from `list.itemAnimator` directly, with no need to create a new one. To make several lists use the same durations, create one and write it to each list's [`itemAnimator`](../recycler-view/itemanimator.md).

## Examples

```js
const animator = new DefaultItemAnimator();
console.log(animator.addDuration, animator.removeDuration, animator.moveDuration, animator.changeDuration);
```

**Result**: The console prints `120 120 250 250`.

## Corresponding Android API

`new DefaultItemAnimator()`.

## See also

- [`itemAnimator`](../recycler-view/itemanimator.md): hand an animator to a list
