---
type: reference
native: "android.view.View#getContext"
---

# `View`: `activity` property

The read-only **`activity`** property is the [activity](../activity.md) the view is in: whichever activity's tree the view is on is the activity. It is `null` while the view is free.

## Value

An [`Activity`](../activity.md), or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- A newly created view is `null`.
- After the view is written as an activity's [`contentView`](../activity/contentview.md), or added to a parent that is already in an activity, it and its whole subtree read that activity.
- After it is taken off the activity's tree ([`removeView()`](../view-group/removeview.md), replacing `contentView`, adding it to a free parent), it is `null` again.
- After the activity is destroyed, the views that were on it read `null` and can be put into a new activity.
- A tree built among free views is still free: a child added to a free parent still reads `null`.

There is no event that announces changes to it. When a view is attached or taken off is decided by your own JS code; when an activity is destroyed, `activitydestroy` is dispatched on [`application`](../application.md).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  const label = new TextView();
  root.addView(label);
  console.log(label.activity);
  e.activity.contentView = root;
  console.log(label.activity === e.activity);
});
```

**Result**: The console prints `null` first and then `true`.

## Corresponding Android API

`View.getContext()`. In Java, a view takes an activity when it is created and it doesn't change afterwards; here a view belongs to whichever activity's tree you put it in, and what you read is an `Activity` or `null`, not a `Context`.

## See also

- [Native classes](../native-classes.md#a-view-is-created-free): free and attached
- [`parent`](parent.md): the parent view
- [`Activity`: `contentView`](../activity/contentview.md): put a view into an activity
