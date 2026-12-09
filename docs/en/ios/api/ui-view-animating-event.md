---
type: reference
native: UIViewAnimatingEvent
status: partial
---

# `UIViewAnimatingEvent`

**`UIViewAnimatingEvent`** represents the end of an animation; [`position`](ui-view-animating-event/position.md) says where it stopped: at the end, at the start, or partway.

The [`finish`](ui-view-property-animator/finish-event.md) event of [`UIViewPropertyAnimator`](ui-view-property-animator.md) is this class.

**Inheritance**: [`Event`](event.md) → `UIViewAnimatingEvent`

## Constructor

[`UIViewAnimatingEvent()`](ui-view-animating-event/constructor.md)

Creates a `UIViewAnimatingEvent`. The runtime creates one itself when it fires `finish`; app code can use it to build an event object and fire it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits the properties of [`Event`](event.md); the most commonly used are `type` and `target`. The properties below are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`position`](ui-view-animating-event/position.md) <small>read-only</small> | Where the animation stopped: `'end'`, `'start'`, or `'current'` |

These properties live on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Events that use this class

| Object | Events |
| --- | --- |
| [`UIViewPropertyAnimator`](ui-view-property-animator.md) | [`finish`](ui-view-property-animator/finish-event.md) |

It can't be canceled: `cancelable` is `false`, and `preventDefault()` has no effect.

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.3, {
  animations() { box.alpha = 0; },
});
animator.addEventListener('finish', (e) => {
  console.log(e instanceof UIViewAnimatingEvent, e.position);
});
animator.startAnimation();
```

**Effect**: After 0.3 seconds, the console prints `true end`.

## Corresponding iOS API

The ObjC completion handler (the block passed to `addCompletion:`) receives a `UIViewAnimatingPosition`. Here it is `position` on the event object.

| ObjC | JS |
| --- | --- |
| `UIViewAnimatingPositionEnd` | `'end'` |
| `UIViewAnimatingPositionStart` | `'start'` |
| `UIViewAnimatingPositionCurrent` | `'current'` |

## See also

- [`UIViewPropertyAnimator`](ui-view-property-animator.md): the object that fires this event
