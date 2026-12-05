---
type: reference
native: androidx.recyclerview.widget.ItemTouchHelper.Callback
status: partial
---

# `RecyclerViewItemEvent`

**`RecyclerViewItemEvent`** 表示用户开始或结束拖动、划动列表里的一项。列表上的 [`itemdragstart`](recycler-view/itemdragstart-event.md)、[`itemdragend`](recycler-view/itemdragend-event.md)、[`itemswipestart`](recycler-view/itemswipestart-event.md)、[`itemswipeend`](recycler-view/itemswipeend-event.md) 是它。它带着被拖、被划的格子 [`view`](recycler-view-item-event/view.md) 和那一项的 [`id`](recycler-view-item-event/id.md)。

它也是拖动和划动其余几个事件对象的基类：[`RecyclerViewItemOffsetEvent`](recycler-view-item-offset-event.md)（每一帧）、[`RecyclerViewItemMoveEvent`](recycler-view-item-move-event.md)（换位置）、[`RecyclerViewItemDismissEvent`](recycler-view-item-dismiss-event.md)（划走）。它们都带 `view` 和 `id`。

**继承关系**：[`Event`](../../api/event.md) → `RecyclerViewItemEvent`

怎么让列表能拖动排序、划走删除，见指南[拖动排序和滑动删除](../guides/list-drag-and-swipe.md)。

## 构造函数

[`RecyclerViewItemEvent()`](recycler-view-item-event/constructor.md)

创建一个 `RecyclerViewItemEvent`。列表派发这些事件时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`view`](recycler-view-item-event/view.md) <small>只读</small> | 被拖、被划的格子 |
| [`id`](recycler-view-item-event/id.md) <small>只读</small> | 那一项的 id |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](../../api/event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | [`itemdragstart`](recycler-view/itemdragstart-event.md)、[`itemdragend`](recycler-view/itemdragend-event.md)、[`itemswipestart`](recycler-view/itemswipestart-event.md)、[`itemswipeend`](recycler-view/itemswipeend-event.md) |

这四个不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。

子类用在 `itemdragmove`、`itemswipemove`、`itemmove`、`itemdismiss` 上，见各自的类页。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['i0', 'i1', 'i2', 'i3', 'i4'];
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 64 };
  e.view = cell;
});
list.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = String(e.id);
});
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragstart', (e) => {
  console.log('开始拖', e.id, e instanceof RecyclerViewItemEvent);
});
list.addEventListener('itemdragend', (e) => {
  console.log('拖完了', e.id, list.items.indexOf(e.id ?? ''));
});
```

**效果**：列表放进页面后，用户长按 `i1` 往下拖过两项再松手，控制台先输出 `开始拖 i1 true`，最后输出 `拖完了 i1 3`：松手时这一项已经挪到了下标 3 的位置。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `ItemTouchHelper.Callback.onSelectedChanged(viewHolder, ACTION_STATE_DRAG)` | `itemdragstart` 事件 |
| `ItemTouchHelper.Callback.onSelectedChanged(viewHolder, ACTION_STATE_SWIPE)` | `itemswipestart` 事件 |
| `ItemTouchHelper.Callback.clearView(recyclerView, viewHolder)` | `itemdragend`、`itemswipeend` 事件 |
| `viewHolder.itemView` | `event.view` |

## 参见

- [拖动排序和滑动删除](../guides/list-drag-and-swipe.md)
- [`RecyclerViewItemOffsetEvent`](recycler-view-item-offset-event.md)、[`RecyclerViewItemMoveEvent`](recycler-view-item-move-event.md)、[`RecyclerViewItemDismissEvent`](recycler-view-item-dismiss-event.md)：子类
- [`RecyclerView`](recycler-view.md)
