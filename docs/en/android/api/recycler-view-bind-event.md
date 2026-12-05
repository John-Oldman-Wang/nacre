---
type: reference
native: androidx.recyclerview.widget.RecyclerView.Adapter
status: partial
---

# `RecyclerViewBindEvent`

**`RecyclerViewBindEvent`** represents the list needing to show an item in a row: the [`bindview`](recycler-view/bindview-event.md) event on a list is one. The listener uses the [`id`](recycler-view-bind-event/id.md) to find the item's data and sets it on the row [`view`](recycler-view-bind-event/view.md).

The same row shows different items one after another, and the event is dispatched once for each change of item; see [`RecyclerView`](recycler-view.md#rows-create-bind-reuse).

**Inheritance**: [`Event`](../../api/event.md) → `RecyclerViewBindEvent`

## Constructor

[`RecyclerViewBindEvent()`](recycler-view-bind-event/constructor.md)

Creates a `RecyclerViewBindEvent`. The list creates it itself when it dispatches `bindview`; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](../../api/event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits properties from [`Event`](../../api/event.md); the most commonly used are `type` and `target`. All the properties in the table below are read-only, and assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`view`](recycler-view-bind-event/view.md) <small>read-only</small> | The row to fill |
| [`id`](recycler-view-bind-event/id.md) <small>read-only</small> | The id of the item to show |
| [`position`](recycler-view-bind-event/position.md) <small>read-only</small> | The index of that item in `items` |
| [`viewType`](recycler-view-bind-event/viewtype.md) <small>read-only</small> | The kind of that item |

These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them one by one. See [Events with fields](../../api/event.md#events-with-fields).

## Which events are this class

| Object | Event |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | [`bindview`](recycler-view/bindview-event.md) |

It can't be canceled: `cancelable` is `false`, and `preventDefault()` has no effect.

## Examples

```js
/** @type {Map<string, string>} */
const titles = new Map([['n1', 'First'], ['n2', 'Second']]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...titles.keys()];
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 48 };
  e.view = cell;
});
list.addEventListener('bindview', (e) => {
  console.log(e instanceof RecyclerViewBindEvent, e.id, e.position, e.viewType);
  if (e.view instanceof TextView) e.view.text = titles.get(String(e.id)) ?? '';
});
```

**Effect**: After the list is put in an activity, the console first prints `true n1 0 default` and then `true n2 1 default`; the two rows show "First" and "Second" respectively.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `Adapter.onBindViewHolder(holder, position)` | `bindview` event |
| `holder.itemView` | `event.view` |
| The `position` parameter | `event.position` |
| `getItemViewType(position)` | `event.viewType` |
| Using `position` to look up your own data | `event.id` |

## See also

- [`bindview`](recycler-view/bindview-event.md): when it is dispatched
- [`RecyclerViewCreateEvent`](recycler-view-create-event.md): the event object for creating a row
- [`RecyclerView`](recycler-view.md)
