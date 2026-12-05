---
type: reference
native: "android.widget.EditText#EditText(Context)"
---

# `EditText()` constructor

The **`EditText()`** constructor creates a free [`EditText`](../edit-text.md): its content is empty and it does not yet belong to any activity.

## Syntax

```
new EditText()
```

### Parameters

None. Extra arguments are ignored.

### Return value

A new `EditText`. Every property has its default value, and `activity` and `parent` are `null`.

### Exceptions

None.

## Description

The text field it creates is [free](../native-classes.md#a-view-is-created-free): you can write its hint, keyboard type, and font size, add listeners, and add it to other views. It appears on the screen only once it is in an activity, and only then can the user tap it and type into it.

The text field is created with no background and with padding of 0. Set its look with `background` and the four paddings; see the guide [Build a text field](../../guides/text-input.md#what-a-new-text-field-looks-like).

Three inherited properties have defaults that differ from other views: [`isClickable`](../view/isclickable.md) and [`isLongClickable`](../view/islongclickable.md) are `true`, and [`focusable`](../view/focusable.md) is `'focusableInTouchMode'`. So the user can focus it by tapping, with no extra setup.

## Examples

```js
const field = new EditText();
console.log(field.activity, field.text === '', field.focusable);
```

**Result**: The console prints `null true focusableInTouchMode`.

## Corresponding Android API

`new EditText(context)`. JS does not pass a `Context`: the native text field is created in whichever activity the text field is put into. It is created without the system theme's style, keeping only the one item "can take focus by a finger tap".

## See also

- [Native classes](../native-classes.md#a-view-is-created-free): free and attached
- [Build a text field](../../guides/text-input.md)
