---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onMove"
---

# `RecyclerViewItemMoveEvent`：`to` 属性

**`to`** 只读属性是拖着的那一项要换到的下标：它刚越过的那一项现在的下标。

## 值

整数，0 或更大。

- 只读。给它赋值抛 `TypeError`。
- 往下拖时比 [`from`](from.md) 大，往上拖时比 `from` 小。
- 监听器没有取消、也没有写 `items` 时，运行时把这一项挪到 `to`：之后 `items[to]` 就是它。拖完松手时，这一项停在最后一次 `itemmove` 的 `to`，别的项的先后顺序不变。
- 用 [`new`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
/** @type {string[]} */
const order = ['a', 'b', 'c', 'd'];
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = order;
list.dragDirections = ['up', 'down'];
list.addEventListener('itemmove', (e) => {
  const [moved] = order.splice(e.from, 1);
  order.splice(e.to, 0, moved);
  list.items = order;
});
```

**效果**：格子在 `createview` 里建好、列表放进页面后，拖动一项时，监听器自己维护 `order`，再把它写进 `items`。监听器写了 `items`，运行时就不再挪，屏幕上的顺序和 `order` 一致。

## 对应的 Android API

`ItemTouchHelper.Callback.onMove(RecyclerView recyclerView, ViewHolder viewHolder, ViewHolder target)` 里 `target.getBindingAdapterPosition()`。

## 参见

- [`from`](from.md)
- [`itemmove`](../recycler-view/itemmove-event.md)
- [`RecyclerViewItemMoveEvent`](../recycler-view-item-move-event.md)
