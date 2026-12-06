---
type: reference
native: "-[UILongPressGestureRecognizer init]"
---

# `UILongPressGestureRecognizer()` constructor

The **`UILongPressGestureRecognizer()`** constructor creates a long-press recognizer: it recognizes the gesture when a single finger is held down for 0.5 seconds.

## Syntax

```
new UILongPressGestureRecognizer()
```

### Parameters

None.

### Return value

A new `UILongPressGestureRecognizer`. [`minimumPressDuration`](minimumpressduration.md) is 0.5 seconds, [`allowableMovement`](allowablemovement.md) is 10 pt, and it isn't attached to any view.

### Exceptions

None.

## Description

It can be subclassed with `class … extends UILongPressGestureRecognizer`; the system doesn't call methods the subclass overrides. See [Subclassing native classes](../native-classes.md#subclassing-native-classes).

## Examples

```js
const card = new UIView();
const press = new UILongPressGestureRecognizer();
press.addEventListener('began', () => {
  console.log('Pressed');
});
card.addGestureRecognizer(press);
```

**Effect**: Hold `card` for 0.5 seconds and the console prints `Pressed`.

## Corresponding iOS API

`[[UILongPressGestureRecognizer alloc] init]`. In native code, `initWithTarget:action:` registers the callback at the same time; here you create the recognizer first and then listen with [`addEventListener()`](../ui-gesture-recognizer/addeventlistener.md).

## See also

- [`began`](../ui-gesture-recognizer/began-event.md): fires when the long press is recognized
