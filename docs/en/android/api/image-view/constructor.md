---
type: reference
native: "android.widget.ImageView#ImageView(Context)"
---

# `ImageView()` constructor

The **`ImageView()`** constructor creates a free [`ImageView`](../image-view.md): it shows nothing and doesn't belong to any activity yet.

## Syntax

```
new ImageView()
```

### Parameters

None. Extra arguments are ignored.

### Return value

A new `ImageView`. Each of its properties is at its default: [`drawable`](drawable.md) is `null` and [`scaleType`](scaletype.md) is `'fitCenter'`; `activity` and `parent` are `null`.

### Exceptions

None.

## Description

The view that is created is [free](../native-classes.md#a-view-is-created-free): you can write `drawable` and `scaleType`, add listeners, and add it to other views; it shows on the screen only after it is put in an activity.

## Examples

```js
const photo = new ImageView();
photo.layout = { width: 120, height: 120 };
photo.scaleType = 'centerCrop';
console.log(photo.activity, photo.drawable, photo.scaleType);
```

**Result**: The console prints `null null centerCrop`.

## Corresponding Android API

`new ImageView(context)`. JS doesn't pass a `Context`: the native view is created on whichever activity the view is put in. It is created without the system theme's style.

## See also

- [Native classes](../native-classes.md#a-view-is-created-free): free and attached
- [`drawable`](drawable.md): sets the image to show
