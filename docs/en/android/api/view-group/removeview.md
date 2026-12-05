---
type: reference
native: "android.view.ViewGroup#removeView"
---

# `ViewGroup`: `removeView()` method

The **`removeView()`** method removes a child view from the container. The removed view becomes free again and can be put somewhere else.

## Syntax

```
removeView(child)
```

### Parameters

**`child`**

The view to remove. It must be a direct child of this container; a child's child doesn't count.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- No parameters passed: `Failed to execute 'removeView' on 'ViewGroup': 1 argument required, but only 0 present.`
- `child` is not a view: `Failed to execute 'removeView' on 'ViewGroup': parameter 1 is not of type 'View'.`

**`DOMException` (`NotFoundError`)**

- `child` is not a child of this container (including a child's child, or one that has already been removed): `Failed to execute 'removeView' on 'ViewGroup': the view is not a child of this view`

## Description

After removal:

- `child`'s [`parent`](../view/parent.md) is `null`, and it is no longer in the container's [`children`](children.md).
- When the container is in an activity, `child` and its whole subtree are taken off the activity: [`activity`](../view/activity.md) reads `null`, and layout results such as [`frame`](../view/frame.md) read `null`.
- Their state and listeners are kept. While taken off, you can keep writing state, and after they are put into an activity again what you wrote takes effect, and listeners receive events as before.
- `child`'s own children aren't touched and stay under it.

If you just want to move a view to another container, call [`addView()`](addview.md) on the new container directly; you don't need to remove it first. If you just want to hide it for now, write [`visibility`](../view/visibility.md): `'gone'` takes no space, and `'invisible'` keeps the space but isn't shown.

## Examples

```js
const list = new LinearLayout();
const banner = new TextView();
banner.text = 'The network is down';
list.addView(banner);
list.removeView(banner);
console.log(banner.parent, list.children.length);
try {
  list.removeView(banner);
} catch (err) {
  console.log(err instanceof DOMException && err.name);
}
```

**Result**: The console prints `null 0` first and then `NotFoundError`: it has already been removed, so removing it again throws.

```js
application.addEventListener('activitycreate', (e) => {
  const root = new FrameLayout();
  const tip = new TextView();
  tip.text = 'First launch';
  root.addView(tip);
  e.activity.contentView = root;
  root.removeView(tip);
  tip.text = 'Welcome back';
  console.log(tip.activity);
  root.addView(tip);
  console.log(tip.activity === e.activity, tip.text);
});
```

**Result**: The console prints `null` first and then `true Welcome back`. The screen shows "Welcome back".

## Corresponding Android API

`ViewGroup.removeView(View)`. In Java, removing a view that isn't a child does nothing; here it throws `NotFoundError`. Java's `removeViewAt(int)` is written as `removeView(group.children[i])`.

## See also

- [`removeAllViews()`](removeallviews.md): remove all child views
- [`addView()`](addview.md): add a child view
- [Native classes](../native-classes.md#a-view-is-created-free): free and attached
