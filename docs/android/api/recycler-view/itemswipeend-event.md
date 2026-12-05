---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#clearView"
---

# `RecyclerView`：`itemswipeend` 事件

**`itemswipeend`** 事件在一次划动结束时派发。它是一次划动的最后一个事件。

## 语法

```
list.addEventListener('itemswipeend', (event) => { })
```

## 事件对象

[`RecyclerViewItemEvent`](../recycler-view-item-event.md)，除 `type`、`target` 外带两个只读字段：

**[`view`](../recycler-view-item-event/view.md)**

刚才被划的格子。

**[`id`](../recycler-view-item-event/id.md)**

那一项的 id。

- 不能取消：`cancelable` 是 `false`。

## 什么时候派发

- 划走了的：在 [`itemdismiss`](itemdismiss-event.md) 之后。这时 `items` 里已经没有它（`itemdismiss` 没被取消时），格子的平移已经还原成 `0`。
- `itemdismiss` 被取消、弹回原位的：弹回的动画做完之后。
- 没划够、自己弹回来的：弹回来之后。
- 一次划动只派发一次。
- 当场派发。

## 示例

```js
const list = new RecyclerView();
list.swipeDirections = ['left'];
list.addEventListener('itemswipeend', (e) => {
  console.log(String(e.id), list.items.includes(e.id ?? '') ? '还在' : '删掉了');
});
```

**效果**：列表放进页面后，每划完一项，控制台输出它的 id 和它还在不在列表里。

## 对应的 Android API

`ItemTouchHelper.Callback.clearView(RecyclerView, ViewHolder)`，划动的那一次。Java 对划走的格子还会在它离开屏幕时再调一次 `clearView()`；JS 里一次划动只派发一次 `itemswipeend`。

## 参见

- [`itemswipestart`](itemswipestart-event.md)
- [`itemdismiss`](itemdismiss-event.md)
