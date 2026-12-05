---
type: reference
native: "android.view.View#setPressed"
---

# `View`: `isPressed` property

The **`isPressed`** property says whether the view is in the pressed state: a finger is pressed on a tappable or long-pressable view.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`.
- The system changes it too: when a finger is held on a tappable or long-pressable view, the system sets it to `true`, and sets it back to `false` after release. So while the view is on an activity, what you read is the system's current value, not necessarily the value last written.
- When written while attached, you read back the value you wrote right away; after that the system can change it again. For example, after writing `true`, tapping the view once makes you read `false` after release.
- At the moment it is taken off an activity, the value at that time is recorded, and what you read afterward is that; a value written while the view is free is set to the system when it is put back on an activity.
- Read in a [`longclick`](longclick-event.md) listener, with the finger still down, it reads `true`.

### Invalid values

There are no invalid values: the value you write is converted with `Boolean()`. Writing `1` gives `true`, writing `''` or `null` gives `false`, and writing the string `'false'` gives `true`.

## Examples

```js
const item = new TextView();
item.text = 'Hold to delete';
item.addEventListener('longclick', () => {
  console.log(item.isPressed);
});
```

**Effect**: After `item` is put in an activity, holding it prints `true` in the console: during a long press the finger is still down.

```js
const row = new TextView();
row.text = 'Selected';
row.isPressed = true;
console.log(row.isPressed);
```

**Result**: The console prints `true`. When `row` is put in an activity, it is also set to the pressed state on the system side.

## Corresponding Android API

`View.setPressed(boolean)` and `View.isPressed()`, combined into one read-write property.

## See also

- [`isClickable`](isclickable.md), [`isLongClickable`](islongclickable.md)
- [`ViewConfiguration.pressedStateDuration`](../view-configuration/pressedstateduration.md): how long the pressed state is shown after a tap
- [Responding to touch and gestures](../../guides/touch.md#changing-the-look-while-pressed)
