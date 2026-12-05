---
type: reference
native: "android.view.View#setClickable"
---

# `View`: `isClickable` property

The **`isClickable`** property says whether the view can be tapped.

## Value

A boolean.

- Readable: yes. What you read is always the value you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `false`. For an [`EditText`](../edit-text.md) it is `true` by default.
- Whether the view can actually be tapped depends on three things, and any one of them makes it tappable:
  - this property is `true`;
  - the view has a [`click`](click-event.md) listener;
  - the view is a [`TextView`](../text-view.md) whose [`isTextSelectable`](../text-view/istextselectable.md) is `true`.
- So if you are listening to `click`, you don't need to write it: even if you write `false`, it can still be tapped. When you read it while listening to `click`, you still read the value you wrote.
- A view whose [`isEnabled`](isenabled.md) is `false` can't be tapped, whatever this property is.

### Invalid values

There are no invalid values: the value you write is converted with `Boolean()`. Writing `1` gives `true`, writing `''` or `null` gives `false`, and writing the string `'false'` gives `true`.

## Examples

```js
const row = new TextView();
row.text = 'Settings';
row.addEventListener('click', () => console.log('Open settings'));
console.log(row.isClickable);
```

**Effect**: The console prints `false`. After `row` is put in an activity, tapping it prints `Open settings`: listening to `click` is enough to make it tappable.

## Corresponding Android API

`View.setClickable(boolean)` and `View.isClickable()`, combined into one read-write property. Java's `setOnClickListener()` sets it to `true` as a side effect; here adding a `click` listener doesn't change the value you read, and after the last listener is removed, whether it can be tapped is decided by this property.

## See also

- [`isLongClickable`](islongclickable.md)
- [`click` event](click-event.md)
- [`isEnabled`](isenabled.md)
