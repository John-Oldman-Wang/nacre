---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onMove"
---

# `RecyclerViewItemMoveEvent`：`from` 属性

**`from`** 只读属性是拖着的那一项现在在 [`items`](../recycler-view/items.md) 里的下标。

## 值

整数，0 或更大。

- 只读。给它赋值抛 `TypeError`。
- 列表派发 `itemmove` 时，`items` 还没有变，`items[from]` 就是拖着的那一项。
- 一直拖着不松手，每越过一项来一次 `itemmove`。上一次换了位置，这一次的 `from` 就是上一次的 [`to`](to.md)。在 Pixel 6（Android 17）上，把下标 1 的 `i1` 往下拖，第一次 `itemmove` 的 `from` 是 1、`to` 是 2。
- 用 [`new`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c', 'd'];
list.dragDirections = ['up', 'down'];
list.addEventListener('itemmove', (e) => {
  console.log(list.items[e.from] === e.id, e.from, '→', e.to);
});
```

**效果**：格子在 `createview` 里建好、列表放进页面后，把 `a` 往下拖过两项，控制台依次输出 `true 0 → 1`、`true 1 → 2`。派发时 `items` 还没变，所以 `items[from]` 总是拖着的那一项。

## 对应的 Android API

`ItemTouchHelper.Callback.onMove(RecyclerView recyclerView, ViewHolder viewHolder, ViewHolder target)` 里 `viewHolder.getBindingAdapterPosition()`。

## 参见

- [`to`](to.md)
- [`RecyclerViewItemMoveEvent`](../recycler-view-item-move-event.md)
