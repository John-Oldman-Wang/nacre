---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#clearView"
---

# `RecyclerView`：`itemdragend` 事件

**`itemdragend`** 事件在一次拖动结束时派发：用户松了手，格子落到了新位置。它是一次拖动的最后一个事件。

## 语法

```
list.addEventListener('itemdragend', (event) => { })
```

## 事件对象

[`RecyclerViewItemEvent`](../recycler-view-item-event.md)，除 `type`、`target` 外带两个只读字段：

**[`view`](../recycler-view-item-event/view.md)**

刚才被拖的格子。

**[`id`](../recycler-view-item-event/id.md)**

那一项的 id。

- 不能取消：`cancelable` 是 `false`。

## 什么时候派发

- 松手后格子落位的动画做完时。一次拖动只派发一次，之后不再有 [`itemdragmove`](itemdragmove-event.md)。
- 当场派发。
- 这时 [`items`](items.md) 已经是拖完之后的顺序，格子的平移已经还原成 `0`，[`positionOf()`](positionof.md) 读到的是它的新位置。
- 拖了但没越过任何一项，也照样派发，`items` 没变。

保存新的顺序（写进本地存储、发给服务器）放在这里做，一次拖动只做一次。

## 示例

```js
const list = new RecyclerView();
list.items = ['a', 'b', 'c'];
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragend', (e) => {
  const at = e.view === null ? null : list.positionOf(e.view);
  console.log(String(e.id), '现在是第', at, '项');
});
```

**效果**：列表放进页面后，把 `a` 拖到最后再松手，控制台输出 `a 现在是第 2 项`。

## 对应的 Android API

`ItemTouchHelper.Callback.clearView(RecyclerView, ViewHolder)`，拖动的那一次。Java 在这里还原格子的样子；JS 里格子已经由运行时还原。

## 参见

- [`itemdragstart`](itemdragstart-event.md)
- [`itemmove`](itemmove-event.md)
- [拖动排序和滑动删除](../../guides/list-drag-and-swipe.md#保存新的顺序)
