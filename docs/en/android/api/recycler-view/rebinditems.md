---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#notifyItemChanged"
---

# `RecyclerView`: `rebindItems()` method

The **`rebindItems()`** method tells the list: the ids of these items didn't change, but their content did. The list dispatches [`bindview`](bindview-event.md) again on the rows they are currently in.

## Syntax

```
rebindItems(ids)
```

### Parameters

**`ids`**

An array (or any other iterable) containing the ids of the items whose content changed. Every id must be in [`items`](items.md).

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- No argument was passed: `Failed to execute 'rebindItems': 1 argument required, but only 0 present.`
- `ids` isn't an iterable (for example just the string `'a'`): `rebindItems: expected an array, got "a"`.
- An id is neither a string nor an integer: for example `rebindItems: ids must be strings or integers, got null`.

**`DOMException`**

`NotFoundError`: an id isn't in `items`, for example `Failed to execute 'rebindItems' on 'RecyclerView': there is no item with id "nope"`.

## Description

- `bindview` is dispatched only for those items that are currently laid out, using the rows they already have, with no change of row and no fade animation. For items that aren't laid out, `bindview` is dispatched anyway when they scroll into view.
- The list's data is only ids. If you change only the data the app stores itself and don't call this method, what is shown on screen doesn't change.
- It can be called while the list is free, and doesn't throw:
  - If the list has been in an activity and was taken out: the next time it is put back in an activity, these items are filled again.
  - If the list has never been in an activity: nothing happens, since every item will be filled once anyway when it is put in an activity.
- It can also be called inside a `bindview` listener: the system waits until this pass of layout finishes and then fills again.
- When an item moves, its row isn't dispatched `bindview` again. If a row shows something that changes with position, such as "which item this is", call `rebindItems()` once for the items that moved after the move.

## Examples

```js
/** @type {Map<string, { name: string, unread: number }>} */
const chats = new Map([
  ['c1', { name: 'Family group', unread: 0 }],
  ['c2', { name: 'Colleagues', unread: 2 }],
]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...chats.keys()];
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 56 };
  e.view = cell;
});
list.addEventListener('bindview', (e) => {
  const chat = chats.get(String(e.id));
  if (!(e.view instanceof TextView) || chat === undefined) return;
  e.view.text = chat.name + (chat.unread > 0 ? ' (' + chat.unread + ')' : '');
});

/** @param {string} id */
function receive(id) {
  const chat = chats.get(id);
  if (chat === undefined) return;
  chat.unread += 1;
  list.rebindItems([id]);
}
setTimeout(() => receive('c1'), 5000);
```

**Effect**: 5 seconds after being put in an activity, the "Family group" row becomes "Family group (1)", in the same row as before, and the other rows don't change.

```js
const list = new RecyclerView();
list.items = ['a', 'b'];
try {
  list.rebindItems(['z']);
} catch (err) {
  console.log(err.name, err.message);
}
```

**Result**: The console prints `NotFoundError Failed to execute 'rebindItems' on 'RecyclerView': there is no item with id "z"`.

## Corresponding Android API

`RecyclerView.Adapter.notifyItemChanged(int position, Object payload)`. In JS you say which items by id, without converting to indexes; the runtime passes a marker to the system, and the system fills again in the existing rows, without the cross-fade animation for changed content.

## See also

- [`bindview`](bindview-event.md)
- [`items`](items.md): adding, removing, and moving items
