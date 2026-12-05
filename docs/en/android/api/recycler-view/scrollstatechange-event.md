---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.OnScrollListener#onScrollStateChanged"
---

# `RecyclerView`: `scrollstatechange` event

The **`scrollstatechange`** event is dispatched when the list's [`scrollState`](scrollstate.md) changes: it starts being dragged by a finger, it starts gliding after the finger lets go, or it stops.

## Syntax

```
list.addEventListener('scrollstatechange', (event) => { })
```

## Event object

[`Event`](../../../api/event.md), with no other fields. Read the new state from `list.scrollState` in the callback.

- It can't be canceled: `cancelable` is `false`.

## When it is dispatched

- It is dispatched once each time `scrollState` changes: it becomes `'dragging'` when a finger presses and drags the list, `'settling'` when it is still gliding after the finger lets go or when code scrolls with an animation, and `'idle'` when it stops.
- It is dispatched one turn later. The `scrollState` read when the callback runs is the system's value at that moment, and when it changed twice in a row, the callback for the first change may already read the value of the second.
- On a Pixel 6 (Android 17), `smoothScrollToPosition()` to item 10 received two events in turn, reading `'settling'` and `'idle'`; when a finger swiped the list, what was read included `'dragging'`.

For things to do when the list stops (such as reading which page a paging list stopped on, or loading images only after it stops), do them in this event when `scrollState` is `'idle'`.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.addEventListener('scrollstatechange', () => {
  if (list.scrollState === 'idle') console.log('stopped');
});
```

**Effect**: After the list is put in an activity, each time scrolling comes to a complete stop, the console prints `stopped`.

## Corresponding Android API

`OnScrollListener.onScrollStateChanged(RecyclerView, int newState)` in `RecyclerView.addOnScrollListener()`. The new state isn't on the event; read `scrollState`.

## See also

- [`scrollState`](scrollstate.md)
- [`snapPosition`](snapposition.md): read which item it stopped at after it stops
- [`scroll`](scroll-event.md)
