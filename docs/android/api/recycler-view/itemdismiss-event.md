---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onSwiped"
---

# `RecyclerView`：`itemdismiss` 事件

**`itemdismiss`** 事件在一项被划走时派发：用户把它划出去够远，或者快速甩了出去。监听器不取消，运行时就把这一项从 [`items`](items.md) 里删掉。

## 语法

```
list.addEventListener('itemdismiss', (event) => { })
```

## 事件对象

[`RecyclerViewItemDismissEvent`](../recycler-view-item-dismiss-event.md)，除 `type`、`target` 外带这些只读字段：

**[`direction`](../recycler-view-item-dismiss-event/direction.md)**

往哪个方向划走的：`'up'`、`'down'`、`'left'`、`'right'`、`'start'`、`'end'` 之一。

**[`view`](../recycler-view-item-event/view.md)、[`id`](../recycler-view-item-event/id.md)**

被划走的格子和那一项的 id。

- 可以取消：`cancelable` 是 `true`。

## 什么时候派发

- 划出去的比例超过 [`swipeThreshold`](swipethreshold.md) 再松手，或者快速甩出去时。没划够、弹回来的，不派发。
- 当场派发。派发的时候 `items` 里还有这一项。
- 监听器执行完之后，按监听器做了什么：

| 监听器 | 结果 |
| --- | --- |
| 什么都没做 | 运行时把这一项从 `items` 里删掉，下面的项跟上来 |
| 调了 `preventDefault()` | 这一项留在 `items` 里，格子从划出去的位置平移回原位 |
| 自己写了 `items` | 以写进去的为准，运行时不再删。写进去的 `items` 里还有这一项，它就弹回原位 |

- 弹回原位的动画时长跟着 [`itemAnimator`](itemanimator.md) 的 `removeDuration`；`itemAnimator` 是 `null` 时是 250 毫秒。
- 之后派发 [`itemswipeend`](itemswipeend-event.md)。弹回原位的，等动画做完才派发。
- 这一项的数据要在这里从 App 自己存的地方删掉。

在 Pixel 6（Android 17）上，往左划走一项：`direction` 是 `'left'`，派发时 `items` 里还有它；之后它从 `items` 里删掉，下面的项跟上来，划走的格子平移还原成 `0`。取消时它留在 `items` 里，格子平移回原位。

## 示例

```js
/** @type {Map<string, string>} */
const notes = new Map([['n1', '买菜'], ['n2', '还书'], ['n3', '订票']]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...notes.keys()];
list.swipeDirections = ['left', 'right'];
list.addEventListener('itemdismiss', (e) => {
  if (e.direction === 'right') {
    e.preventDefault();
    console.log('归档', notes.get(String(e.id)));
    return;
  }
  notes.delete(String(e.id));
});
```

**效果**：列表放进页面后，往左划走的一项被删掉；往右划的一项弹回原位，控制台输出 `归档` 和它的内容。

## 对应的 Android API

`ItemTouchHelper.Callback.onSwiped(ViewHolder, int direction)`。Java 在这里要自己删数据、调 `notifyItemRemoved()`，要留下时调 `notifyItemChanged()` 让它回来；JS 里运行时替你删，留下用 `preventDefault()`。`direction` 是 `ItemTouchHelper.LEFT` 这类整数，这里是 `'left'` 这类字符串。

## 参见

- [`swipeDirections`](swipedirections.md)：能往哪划走
- [`itemswipeend`](itemswipeend-event.md)
- [`RecyclerViewItemDismissEvent`](../recycler-view-item-dismiss-event.md)
- [拖动排序和滑动删除](../../guides/list-drag-and-swipe.md#划走删除)
