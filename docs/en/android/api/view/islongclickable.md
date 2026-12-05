---
type: reference
native: "android.view.View#setLongClickable"
---

# `View`: `isLongClickable` property

The **`isLongClickable`** property says whether the view can be long-pressed.

## Value

A boolean.

- Readable: yes. What you read is always the value you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `false`. For an [`EditText`](../edit-text.md) it is `true` by default.
- Whether the view can actually be long-pressed depends on three things, and any one of them makes it long-pressable:
  - this property is `true`;
  - the view has a [`longclick`](longclick-event.md) listener;
  - the view is a [`TextView`](../text-view.md) whose [`isTextSelectable`](../text-view/istextselectable.md) is `true`.
- So if you are listening to `longclick`, you don't need to write it: even if you write `false`, it can still be long-pressed. When you read it while listening to `longclick`, you still read the value you wrote.

### Invalid values

There are no invalid values: the value you write is converted with `Boolean()`. Writing `1` gives `true`, writing `''` or `null` gives `false`, and writing the string `'false'` gives `true`.

## Examples

```js
const item = new TextView();
item.text = 'Photo';
item.addEventListener('longclick', () => console.log('Show the menu'));
console.log(item.isLongClickable);
```

**Effect**: The console prints `false`. After `item` is put in an activity, holding it prints `Show the menu`: listening to `longclick` is enough to make it long-pressable.

## Corresponding Android API

`View.setLongClickable(boolean)` and `View.isLongClickable()`, combined into one read-write property. Java's `setOnLongClickListener()` sets it to `true` as a side effect; here adding a `longclick` listener doesn't change the value you read.

## See also

- [`isClickable`](isclickable.md)
- [`longclick` event](longclick-event.md)
