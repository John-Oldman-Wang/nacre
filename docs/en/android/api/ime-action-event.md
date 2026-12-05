---
type: reference
native: android.widget.TextView.OnEditorActionListener
---

# `ImeActionEvent`

**`ImeActionEvent`** represents the user pressing the action key on the keyboard, or the Enter key of a hardware keyboard.

The [`imeaction`](edit-text/imeaction-event.md) event of [`EditText`](edit-text.md) is an `ImeActionEvent`. It says which action the system reported. If a listener calls `preventDefault()`, the system does not perform the default action of the key (inserting a line break, moving focus to the next view, hiding the keyboard).

**Inheritance**: [`Event`](../../api/event.md) → `ImeActionEvent`

## Constructor

[`ImeActionEvent()`](ime-action-event/constructor.md)

Creates an `ImeActionEvent`. The runtime creates it itself when it fires `imeaction`. App code can also use it to build an event object and fire it with [`dispatchEvent()`](../../api/event-target/dispatchevent.md) to try out a listener.

## Instance properties

`ImeActionEvent` also inherits the properties of [`Event`](../../api/event.md); the most commonly used are `type`, `target`, and `cancelable`.

| Property | Description |
| --- | --- |
| [`action`](ime-action-event/action.md) <small>read-only</small> | The action the system reported |

This property is on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` do not return it, so read it directly. See [Events with fields](../../api/event.md#events-with-fields).

## Which events use this class

| Object | Event |
| --- | --- |
| [`EditText`](edit-text.md) | [`imeaction`](edit-text/imeaction-event.md) |

An `imeaction` fired by the runtime is cancelable: `cancelable` is `true`. Listeners run on the spot, and the system decides whether to perform the default action only after all listeners have run.

## Examples

```js
const field = new EditText();
field.isMultiline = false;
field.imeAction = 'next';
field.addEventListener('imeaction', () => {
  console.log('Action key pressed');
});
const event = new ImeActionEvent('imeaction', { action: 'next', cancelable: true });
console.log(field.dispatchEvent(event), event.action);
```

**Result**: The console prints `Action key pressed` first, then `true next`. An event you fire yourself only runs the listeners; focus does not move.

## Corresponding Android API

`onEditorAction(v, actionId, event)` of `TextView.OnEditorActionListener`. `actionId` is `action`. Returning `true` from the callback corresponds to calling `preventDefault()`.

## See also

- [`imeaction`](edit-text/imeaction-event.md): where this event is fired
- [`imeAction`](edit-text/imeaction.md): the action key of a text field
