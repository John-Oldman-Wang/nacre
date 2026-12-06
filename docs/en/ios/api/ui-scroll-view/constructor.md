---
type: reference
native: "-[UIScrollView init]"
---

# `UIScrollView()` constructor

The **`UIScrollView()`** constructor creates a scroll view.

## Syntax

```
new UIScrollView()
```

### Parameters

None.

### Return value

A new `UIScrollView`. Its size is 0 and so is its content area; position and size must be set with constraints or `frame`.

### Exceptions

None.

## Description

It can be subclassed with `class … extends UIScrollView`; the system doesn't call methods the subclass overrides. See [Subclassing native classes](../native-classes.md#subclassing-native-classes).

## Examples

```js
const scroller = new UIScrollView();
console.log(scroller.contentSize.width, scroller.contentSize.height);
```

**Result**: logs `0 0`.

## Corresponding iOS API

`[[UIScrollView alloc] init]`.

## See also

- [Building a scrolling view](../../guides/scrolling.md)
