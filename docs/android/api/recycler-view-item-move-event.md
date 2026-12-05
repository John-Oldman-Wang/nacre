---
type: reference
native: androidx.recyclerview.widget.ItemTouchHelper.Callback
status: partial
---

# `RecyclerViewItemMoveEvent`

**`RecyclerViewItemMoveEvent`** 表示拖着的一项越过了旁边那项，要从 [`from`](recycler-view-item-move-event/from.md) 换到 [`to`](recycler-view-item-move-event/to.md)。列表上的 [`itemmove`](recycler-view/itemmove-event.md) 事件是它。

派发的那一刻，列表的 [`items`](recycler-view/items.md) 还是换位置之前的。监听器执行完，运行时按下面的规则决定换不换：

- 没有调 `preventDefault()`、也没有写 `items`：运行时把这一项在 `items` 里从 `from` 挪到 `to`，格子跟着挪过去。
- 调了 `preventDefault()`：不换，`items` 不变。
- 自己写了 `items`：以写进去的为准，运行时不再挪。

**继承关系**：[`Event`](../../api/event.md) → [`RecyclerViewItemEvent`](recycler-view-item-event.md) → `RecyclerViewItemMoveEvent`

## 构造函数

[`RecyclerViewItemMoveEvent()`](recycler-view-item-move-event/constructor.md)

创建一个 `RecyclerViewItemMoveEvent`。列表派发 `itemmove` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`from`](recycler-view-item-move-event/from.md) <small>只读</small> | 这一项现在的下标 |
| [`to`](recycler-view-item-move-event/to.md) <small>只读</small> | 要换到的下标 |
| [`view`](recycler-view-item-event/view.md) <small>只读</small> | 拖着的格子。继承自 `RecyclerViewItemEvent` |
| [`id`](recycler-view-item-event/id.md) <small>只读</small> | 拖着的那一项的 id。继承自 `RecyclerViewItemEvent` |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](../../api/event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | [`itemmove`](recycler-view/itemmove-event.md) |

可以取消：列表派发的 `itemmove` 的 `cancelable` 是 `true`，`preventDefault()` 让这一次不换位置。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['pinned', 'a', 'b', 'c'];
list.dragDirections = ['up', 'down'];
list.addEventListener('itemmove', (e) => {
  if (e.to === 0) e.preventDefault();
});
```

**效果**：格子在 `createview` 里建好、列表放进页面后，拖动 `a`、`b`、`c` 可以互相换位置，但拖不到 `pinned` 上面：要换到下标 0 的那几次被取消了。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `ItemTouchHelper.Callback.onMove(recyclerView, viewHolder, target)` | `itemmove` 事件 |
| `viewHolder.getBindingAdapterPosition()` | `event.from` |
| `target.getBindingAdapterPosition()` | `event.to` |
| `onMove()` 返回 `false` | `event.preventDefault()` |
| 在 `onMove()` 里改数据、调 `notifyItemMoved()` | 不用写：运行时改 `items` |

## 参见

- [`itemmove`](recycler-view/itemmove-event.md)：什么时候派发
- [`RecyclerViewItemEvent`](recycler-view-item-event.md)：父类
- [拖动排序和滑动删除](../guides/list-drag-and-swipe.md)
