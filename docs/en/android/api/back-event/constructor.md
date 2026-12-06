---
type: reference
---

# `BackEvent()` constructor

The **`BackEvent()`** constructor creates a [`BackEvent`](../back-event.md).

The `backstart` and `backprogress` events an activity dispatches are created by the runtime. Create one yourself to simulate a back gesture in tests with `dispatchEvent()`.

## Syntax

```
new BackEvent(type)
new BackEvent(type, { progress, touchX, touchY, swipeEdge, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. What an activity dispatches is `'backstart'` and `'backprogress'`.

**`options.progress`**

Optional, corresponds to [`progress`](progress.md). Converted to a number with `Number()`, so `'0.5'` gives `0.5`. If omitted it is `0`.

**`options.touchX`**, **`options.touchY`**

Optional, correspond to [`touchX`](touchx.md) and [`touchY`](touchy.md), in dp. A number or `null`; a number is converted with `Number()`. If omitted it is `null`.

**`options.swipeEdge`**

Optional, corresponds to [`swipeEdge`](swipeedge.md): `'left'`, `'right'`, or `'none'`, converted to a string with `String()`. If omitted it is `'none'`.

**`options.cancelable`**

Optional, a boolean, converted by truthiness. If omitted it is `false`.

When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

The newly created `BackEvent`.

### Exceptions

**`TypeError`**

- No event name is passed: `Failed to construct 'BackEvent': 1 argument required, but only 0 present.`
- `progress` isn't a finite number after conversion: for example, passing `'abc'` throws `BackEvent: init.progress must be a finite number, got "abc"`.
- `touchX` or `touchY` isn't `null` and isn't a finite number after conversion either: for example, passing `'abc'` for `touchX` throws `BackEvent: init.touchX must be a finite number, got "abc"`.
- `swipeEdge` is not `'left'`, `'right'`, or `'none'`: for example, `BackEvent: init.swipeEdge has no value "top"; expected one of: left / right / none`.
- It is called as a function, without `new`.

## Examples

```js
const event = new BackEvent('backprogress', { progress: 0.5, touchX: 10, touchY: 20, swipeEdge: 'right' });
console.log(event.progress, event.touchX, event.touchY, event.swipeEdge, event.cancelable);

const empty = new BackEvent('backstart');
console.log(empty.progress, empty.touchX, empty.touchY, empty.swipeEdge);
```

**Result**: The console prints `0.5 10 20 right false` and then `0 null null none`.

## Corresponding Android API

There is no corresponding system API. When the system calls `OnBackPressedCallback.handleOnBackStarted` or `handleOnBackProgressed`, the runtime creates this event object.

## See also

- [`BackEvent`](../back-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): dispatch an event you created yourself
