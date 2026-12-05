---
type: reference
native: androidx.recyclerview.widget.ItemTouchHelper.Callback
status: partial
---

# `RecyclerViewItemDismissEvent`

**`RecyclerViewItemDismissEvent`** 表示用户把一项划走了，要把它删掉。列表上的 [`itemdismiss`](recycler-view/itemdismiss-event.md) 事件是它。[`direction`](recycler-view-item-dismiss-event/direction.md) 是往哪个方向划走的。

派发的那一刻，这一项还在列表的 [`items`](recycler-view/items.md) 里。监听器执行完，运行时按下面的规则决定删不删：

- 没有调 `preventDefault()`、也没有写 `items`：运行时把这一项从 `items` 里删掉，下面的项跟上来。
- 调了 `preventDefault()`：不删，格子从划出去的位置平移回原位。
- 自己写了 `items`：以写进去的为准。写进去的 `items` 里还有这一项，格子同样弹回原位。

弹回原位的动画做完，才派发 [`itemswipeend`](recycler-view/itemswipeend-event.md)。

**继承关系**：[`Event`](../../api/event.md) → [`RecyclerViewItemEvent`](recycler-view-item-event.md) → `RecyclerViewItemDismissEvent`

## 构造函数

[`RecyclerViewItemDismissEvent()`](recycler-view-item-dismiss-event/constructor.md)

创建一个 `RecyclerViewItemDismissEvent`。列表派发 `itemdismiss` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`direction`](recycler-view-item-dismiss-event/direction.md) <small>只读</small> | 往哪个方向划走的 |
| [`view`](recycler-view-item-event/view.md) <small>只读</small> | 被划走的格子。继承自 `RecyclerViewItemEvent` |
| [`id`](recycler-view-item-event/id.md) <small>只读</small> | 被划走的那一项的 id。继承自 `RecyclerViewItemEvent` |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](../../api/event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | [`itemdismiss`](recycler-view/itemdismiss-event.md) |

可以取消：列表派发的 `itemdismiss` 的 `cancelable` 是 `true`，`preventDefault()` 让这一项留下、弹回原位。

## 示例

```js
/** @type {Map<string, string>} */
const mails = new Map([['m1', '会议纪要'], ['m2', '发票'], ['m3', '周报']]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...mails.keys()];
list.swipeDirections = ['left'];
list.addEventListener('itemdismiss', (e) => {
  mails.delete(String(e.id));
  console.log('删了', e.id, '往', e.direction);
});
```

**效果**：格子在 `createview` 里建好、列表放进页面后，往左把「发票」那一项划走，控制台输出 `删了 m2 往 left`；运行时把 `m2` 从 `items` 里删掉，下面的项跟上来。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `ItemTouchHelper.Callback.onSwiped(viewHolder, direction)` | `itemdismiss` 事件 |
| 参数 `direction`（整数） | `event.direction`（字符串） |
| 在 `onSwiped()` 里删数据、调 `notifyItemRemoved()` | 不用写：运行时改 `items` |
| 不删、调 `notifyItemChanged()` 让它回来 | `event.preventDefault()` |

## 参见

- [`itemdismiss`](recycler-view/itemdismiss-event.md)：什么时候派发
- [`RecyclerViewItemEvent`](recycler-view-item-event.md)：父类
- [拖动排序和滑动删除](../guides/list-drag-and-swipe.md)
