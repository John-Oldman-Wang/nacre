---
type: reference
---

# `WindowInsetsAnimationEvent()` constructor

The **`WindowInsetsAnimationEvent()`** constructor creates a [`WindowInsetsAnimationEvent`](../window-insets-animation-event.md).

Events of this class dispatched by the activity are created by the runtime. Create one yourself to simulate the start or the end of an animation in a test with `dispatchEvent()`.

## Syntax

```
new WindowInsetsAnimationEvent(type)
new WindowInsetsAnimationEvent(type, { animation, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string by `String()`. The activity dispatches `'windowinsetsanimationprepare'`, `'windowinsetsanimationstart'` and `'windowinsetsanimationend'`.

**`options.animation`**

Optional, corresponds to [`animation`](animation.md). A [`WindowInsetsAnimation`](../window-insets-animation.md) or `null`, put into the event object as is, without conversion. If omitted, it is `null`.

A `WindowInsetsAnimation` can't be created with `new`; get one from these events dispatched by the activity.

**`options.cancelable`**

Optional, a boolean, converted by truthiness. If omitted, it is `false`.

When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

The new `WindowInsetsAnimationEvent`.

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'WindowInsetsAnimationEvent': 1 argument required, but only 0 present.`
- `options.animation` is neither a `WindowInsetsAnimation` nor `null`: for example, passing `{}` throws `WindowInsetsAnimationEvent: init.animation must be null or a WindowInsetsAnimation, got an Object`.
- Called as a function, without `new`.

## Examples

```js
const event = new WindowInsetsAnimationEvent('windowinsetsanimationend');
console.log(event.animation, event.cancelable);
```

**Result**: The console prints `null false`.

## Corresponding Android API

There is no corresponding system API. When the system calls `onPrepare`, `onStart` and `onEnd` of `WindowInsetsAnimation.Callback`, the runtime creates this event object.

## See also

- [`WindowInsetsAnimationEvent`](../window-insets-animation-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you created yourself
