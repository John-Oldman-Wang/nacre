---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onSelectedChanged"
---

# `RecyclerView`：`itemswipestart` 事件

**`itemswipestart`** 事件在用户开始划一项时派发。它是一次划动的第一个事件。

## 语法

```
list.addEventListener('itemswipestart', (event) => { })
```

## 事件对象

[`RecyclerViewItemEvent`](../recycler-view-item-event.md)，除 `type`、`target` 外带两个只读字段：

**[`view`](../recycler-view-item-event/view.md)**

被划的格子。

**[`id`](../recycler-view-item-event/id.md)**

被划的那一项的 id。

- 不能取消：`cancelable` 是 `false`。

## 什么时候派发

- [`swipeDirections`](swipedirections.md) 不是空数组、这一项的种类能划（[`swipeViewTypes`](swipeviewtypes.md)）时，用户的手指在这一项上往能划的方向划（[`isItemViewSwipeEnabled`](isitemviewswipeenabled.md) 是 `true`），或者在拖把手上调了 [`startSwipe()`](startswipe.md)、手指开始移动时。
- 当场派发。
- 一次划动的事件依次是：`itemswipestart`；划的过程中每一帧一个 [`itemswipemove`](itemswipemove-event.md)；划出去够远时一个 [`itemdismiss`](itemdismiss-event.md)；最后是 [`itemswipeend`](itemswipeend-event.md)。没划够、弹回来时没有 `itemdismiss`。

## 示例

```js
const list = new RecyclerView();
list.swipeDirections = ['left'];
list.addEventListener('itemswipestart', (e) => {
  console.log('开始划', e.id);
});
```

**效果**：列表放进页面后，往左划一项时，控制台输出 `开始划` 和那一项的 id。

## 对应的 Android API

`ItemTouchHelper.Callback.onSelectedChanged(ViewHolder, int actionState)`，`actionState` 是 `ACTION_STATE_SWIPE` 的那一次。

## 参见

- [`itemswipeend`](itemswipeend-event.md)
- [拖动排序和滑动删除](../../guides/list-drag-and-swipe.md)
