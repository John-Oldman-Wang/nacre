---
type: reference
native: androidx.recyclerview.widget.RecyclerView.Adapter
status: partial
---

# `RecyclerViewCreateEvent`

**`RecyclerViewCreateEvent`** represents the list needing a new row: the [`createview`](recycler-view/createview-event.md) event on a list is one. The listener creates a view and writes it to the event's [`view`](recycler-view-create-event/view.md), and that view becomes a row of the list.

A row is the view that shows one item in the list, created in JS; see [`RecyclerView`](recycler-view.md#rows-create-bind-reuse). [`viewType`](recycler-view-create-event/viewtype.md) says which kind of row is wanted.

**Inheritance**: [`Event`](../../api/event.md) → `RecyclerViewCreateEvent`

## Constructor

[`RecyclerViewCreateEvent()`](recycler-view-create-event/constructor.md)

Creates a `RecyclerViewCreateEvent`. The list creates it itself when it dispatches `createview`; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](../../api/event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits properties from [`Event`](../../api/event.md); the most commonly used are `type` and `target`.

| Property | Description |
| --- | --- |
| [`viewType`](recycler-view-create-event/viewtype.md) <small>read-only</small> | Which kind of row is wanted |
| [`view`](recycler-view-create-event/view.md) | The row: the listener writes the view it created here |

`view` is the only writable field in this group of events. These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them one by one. See [Events with fields](../../api/event.md#events-with-fields).

## Which events are this class

| Object | Event |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | [`createview`](recycler-view/createview-event.md) |

It can't be canceled: `cancelable` is `false`, and `preventDefault()` has no effect.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b'];
list.addEventListener('createview', (e) => {
  console.log(e instanceof RecyclerViewCreateEvent, e.viewType, e.view);
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 48 };
  e.view = cell;
});
```

**Effect**: When the list is put in an activity and needs to create its first row, the console prints `true default null`: `view` starts as `null`, and the `TextView` the listener writes becomes the row.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `Adapter.onCreateViewHolder(parent, viewType)` | `createview` event |
| The `viewType` parameter (an integer) | `event.viewType` (a string) |
| The returned `ViewHolder` | The view written to `event.view` |

## See also

- [`createview`](recycler-view/createview-event.md): when it is dispatched
- [`RecyclerViewBindEvent`](recycler-view-bind-event.md): the event object of the `bindview` that follows
- [`RecyclerView`](recycler-view.md)
