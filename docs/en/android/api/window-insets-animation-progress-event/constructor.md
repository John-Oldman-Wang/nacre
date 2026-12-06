---
type: reference
---

# `WindowInsetsAnimationProgressEvent()` constructor

The **`WindowInsetsAnimationProgressEvent()`** constructor creates a [`WindowInsetsAnimationProgressEvent`](../window-insets-animation-progress-event.md).

Events of this class dispatched by the activity are created by the runtime. Create one yourself to simulate one frame of an animation in a test with `dispatchEvent()`.

## Syntax

```
new WindowInsetsAnimationProgressEvent(type)
new WindowInsetsAnimationProgressEvent(type, { windowInsets, animations, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string by `String()`. The activity dispatches `'windowinsetsanimationprogress'`.

**`options.windowInsets`**

Optional, corresponds to [`windowInsets`](windowinsets.md). A [`WindowInsets`](../window-insets.md) or `null`, put into the event object as is, without conversion. If omitted, it is `null`.

`WindowInsets` can't be created with `new`; you can use the one read from the activity's [`windowInsets`](../activity/windowinsets.md).

**`options.animations`**

Optional, corresponds to [`animations`](animations.md). An array that holds [`WindowInsetsAnimation`](../window-insets-animation.md). The runtime copies it, freezes the copy and puts it into the event object; changing the original array afterward doesn't affect the event. If omitted, it is a frozen empty array.

**`options.cancelable`**

Optional, a boolean, converted by truthiness. If omitted, it is `false`.

When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

The new `WindowInsetsAnimationProgressEvent`.

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'WindowInsetsAnimationProgressEvent': 1 argument required, but only 0 present.`
- `options.windowInsets` is neither a `WindowInsets` nor `null`: for example, passing `{}` throws `WindowInsetsAnimationProgressEvent: init.windowInsets must be null or a WindowInsets, got an Object`.
- `options.animations` is not an array: for example, passing `null` throws `WindowInsetsAnimationProgressEvent: init.animations must be an array, got null`.
- An element in `options.animations` is not a `WindowInsetsAnimation`: for example, passing `[{}]` throws `WindowInsetsAnimationProgressEvent: init.animations: elements must be WindowInsetsAnimation, got an Object`.
- Called as a function, without `new`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const event = new WindowInsetsAnimationProgressEvent('windowinsetsanimationprogress', { windowInsets: insets });
    console.log(event.windowInsets === insets, event.animations.length);
  });
});
```

**Result**: After the activity's window is attached to the screen, the console prints `true 0`: the `windowInsets` you gave comes back as is, and `animations`, which you didn't give, is an empty array.

## Corresponding Android API

There is no corresponding system API. When the system calls `WindowInsetsAnimation.Callback.onProgress`, the runtime creates this event object.

## See also

- [`WindowInsetsAnimationProgressEvent`](../window-insets-animation-progress-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you created yourself
