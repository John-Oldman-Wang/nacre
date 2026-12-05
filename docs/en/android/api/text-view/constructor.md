---
type: reference
native: "android.widget.TextView#TextView(Context)"
---

# `TextView()` constructor

The **`TextView()`** constructor creates a free [`TextView`](../text-view.md): its text is empty, and it doesn't belong to any activity yet.

## Syntax

```
new TextView()
```

### Parameters

None. Extra arguments are ignored.

### Return value

A new `TextView`. Every property is at its default, and `activity` and `parent` are `null`.

### Exceptions

None.

## Description

The view it creates is [free](../native-classes.md#a-view-is-created-free): you can write its text, size, and color, add listeners, and add it to other views; it is shown on the screen only after it is put in an activity.

## Examples

```js
const label = new TextView();
label.text = 'Hello';
console.log(label.activity, label.text);
```

**Result**: The console prints `null Hello`.

## Corresponding Android API

`new TextView(context)`. JS doesn't pass a `Context`: the native view is created on whichever activity the view is put in. It is created without the system theme's styles.

## See also

- [Native classes](../native-classes.md#a-view-is-created-free): free and attached
- [`text`](text.md): set the text
