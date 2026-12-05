---
type: reference
native: "android.view.View#setContentDescription"
---

# `View`: `contentDescription` property

The **`contentDescription`** property is the **name** the screen reader reads: what this view is. The screen reader (TalkBack) is the screen reader built into Android, for users who can't see the screen well; when it stops on a view, it first reads that view's name.

A button that has only an icon and no text must have it set, otherwise the screen reader has nothing to read.

## Value

A string, or `null`.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system.
- Default: `null`, no name.
- A name that isn't an empty string makes the screen reader stop on this view: when [`importantForAccessibility`](importantforaccessibility.md) is `'auto'`, a view with a name counts as a focus point, even if it can't be tapped and has no text. After the name is cleared (write `null` or `''`), the system decides again whether it is a stop. Both points were verified in the screen reader's structure on a Pixel 6 (Android 17).
- The name says what it is ("Refresh balance"), not a type such as "button".
- How TalkBack actually reads it is **not verified on a device** (it has not been listened to with the screen reader on).

### Invalid values

It doesn't report an error. The value is converted to a string with `String()`: writing `5` reads back `'5'`. `null` and `undefined` give `null`.

## Examples

```js
const refresh = new ImageView();
refresh.layout = { width: 48, height: 48 };
refresh.contentDescription = 'Refresh balance';
refresh.addEventListener('click', () => {
  console.log('Refresh');
});
console.log(refresh.contentDescription);
```

**Result**: The console prints `Refresh balance`. After it is put in an activity, when the screen reader stops on this icon it says "Refresh balance". How it sounds is **not verified on a device**.

## Corresponding Android API

`View.setContentDescription(CharSequence)` and `getContentDescription()`. When Java sets a name it also changes `importantForAccessibility` from `AUTO` to `YES`, and doesn't change it back when the name is cleared; here, the `importantForAccessibility` you read back is always the value JS wrote, and after the name is cleared the screen reader no longer stops on this empty view.

## See also

- [`stateDescription`](statedescription.md): the state read after the name
- [`importantForAccessibility`](importantforaccessibility.md): whether the screen reader stops
- [Make the screen reader read your interface correctly](../../guides/accessibility.md)
