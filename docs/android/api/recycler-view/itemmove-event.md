---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onMove"
---

# `RecyclerView`：`itemmove` 事件

**`itemmove`** 事件在被拖的那一项越过旁边那项、要和它换位置时派发。监听器不取消，运行时就在 [`items`](items.md) 里把它挪过去。

## 语法

```
list.addEventListener('itemmove', (event) => { })
```

## 事件对象

[`RecyclerViewItemMoveEvent`](../recycler-view-item-move-event.md)，除 `type`、`target` 外带这些只读字段：

**[`from`](../recycler-view-item-move-event/from.md)**

被拖的那一项现在在 `items` 里的下标。

**[`to`](../recycler-view-item-move-event/to.md)**

它要挪到的下标。

**[`view`](../recycler-view-item-event/view.md)、[`id`](../recycler-view-item-event/id.md)**

被拖的格子和那一项的 id。

- 可以取消：`cancelable` 是 `true`。

## 什么时候派发

- 拖着的一项越过旁边那项的比例超过 [`moveThreshold`](movethreshold.md) 时。拖过好几项，每越过一项派发一次。
- 当场派发。派发的时候 `items` 还是挪之前的。
- 监听器执行完之后，按监听器做了什么：

| 监听器 | 结果 |
| --- | --- |
| 什么都没做 | 运行时把这一项在 `items` 里从 `from` 挪到 `to`，格子跟着挪过去，旁边那项让开 |
| 调了 `preventDefault()` | 不换位置，`items` 不变 |
| 自己写了 `items` | 以写进去的为准，运行时不再挪 |

- 手指一直在拖，后面每越过一项还会来一次 `itemmove`。监听器要一直自己决定 `items`，每一次都要写。
- 被拖的格子还是原来那个格子，跟着挪到新位置，不重新派发 [`bindview`](bindview-event.md)。

在 Pixel 6（Android 17）上，把第 1 项往下拖两格半：第一次 `itemmove` 是从 1 到 2，派发时 `items` 还是原来的顺序；松手后它停在第 3 项，别的项顺序不变、一个不少。

## 示例

```js
const list = new RecyclerView();
list.items = [{ id: 'pinned', viewType: 'header' }, 'a', 'b', 'c'];
list.dragDirections = ['up', 'down'];
list.dragViewTypes = ['default'];
list.addEventListener('itemmove', (e) => {
  if (e.to === 0) e.preventDefault();
});
```

**效果**：列表放进页面后，`a`、`b`、`c` 能互相拖动换位置，但拖不到置顶的那一项前面去；置顶的那一项自己不能拖。

```js
/** @type {string[]} */
const order = ['a', 'b', 'c', 'd'];
const list = new RecyclerView();
list.items = order;
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragend', () => {
  order.length = 0;
  for (const item of list.items) order.push(String(item));
  console.log(order.join(','));
});
```

**效果**：每次拖完，`order` 换成列表里的新顺序，控制台输出它，比如 `b,a,c,d`。在 `itemdragend` 里保存一次就够，不用每次 `itemmove` 都存。

## 对应的 Android API

`ItemTouchHelper.Callback.onMove(RecyclerView, ViewHolder source, ViewHolder target)`。Java 在这里要自己挪数据、调 `notifyItemMoved()`、返回 `true`；JS 里运行时替你挪 `items`，监听器只在要拦住或者接手时才写代码。返回 `false` 对应 `preventDefault()`。

## 参见

- [`itemdragend`](itemdragend-event.md)：拖完了
- [`moveThreshold`](movethreshold.md)：拖过多少才换位置
- [`RecyclerViewItemMoveEvent`](../recycler-view-item-move-event.md)
