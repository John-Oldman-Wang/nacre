---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#getMovementFlags"
---

# `RecyclerView`：`dragDirections` 属性

**`dragDirections`** 属性列出列表里的项能往哪几个方向拖。不是空数组时，用户按住一项就能把它拖到别的位置，松手后它留在新的位置上。

## 值

字符串数组，每个元素是下面的名字之一：

| 名字 | 方向 |
| --- | --- |
| `'up'` | 往上 |
| `'down'` | 往下 |
| `'left'` | 往左 |
| `'right'` | 往右 |
| `'start'` | 往起始的一边。从左往右写的语言里是左边 |
| `'end'` | 往结束的一边。从左往右写的语言里是右边 |

- 可读：是。读回的是写进去的数组的冻结副本。
- 可写：是。视图自由时也能写。写进去之后再改原来的数组，属性不变。
- 默认值：`[]`：项不能拖。
- 竖着的列表写 `['up', 'down']`，横着的列表写 `['start', 'end']` 或 `['left', 'right']`，网格四个方向都写。
- 哪几种项能拖，由 [`dragViewTypes`](dragviewtypes.md) 决定。
- 怎么开始拖：[`isLongPressDragEnabled`](islongpressdragenabled.md) 是 `true`（默认）时长按一项就开始；也可以在拖把手上调 [`startDrag()`](startdrag.md)。
- 拖的过程中派发 [`itemdragstart`](itemdragstart-event.md)、[`itemdragmove`](itemdragmove-event.md)、[`itemmove`](itemmove-event.md)、[`itemdragend`](itemdragend-event.md)。拖着的项每越过旁边的一项，运行时就在 [`items`](items.md) 里把它挪过去。
- 拖到列表的边上，列表自己跟着滚。

### 写错时

- 有一个不认识的名字：不抛异常，控制台输出一条警告，列出全部可用的名字，整个数组都不生效，属性保持原来的值。比如 `[Nacre] dragDirections has no value "diagonal"; expected one of: up / down / left / right / start / end, ignored`。
- 不是能迭代的对象（比如只写 `'up'`，或者 `null`）：抛 `TypeError`，比如 `dragDirections: expected an array, got "up"`。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragend', () => {
  console.log(list.items.join(','));
});
```

**效果**：放进页面后，长按一项就能上下拖。松手后控制台输出新的顺序。

## 对应的 Android API

`ItemTouchHelper.Callback.getMovementFlags()` 返回值里拖动的那一半（`makeMovementFlags(dragFlags, swipeFlags)` 的 `dragFlags`），以及 `new ItemTouchHelper(callback).attachToRecyclerView(rv)`。`ItemTouchHelper.UP | ItemTouchHelper.DOWN` 写成 `['up', 'down']`。不用继承 `Callback`，也不用另外建 `ItemTouchHelper`：拖动和划走的设置都是列表上的状态，`dragDirections` 和 [`swipeDirections`](swipedirections.md) 都是空数组时，列表上就没有拖动和划走。

## 参见

- [拖动排序和滑动删除](../../guides/list-drag-and-swipe.md)
- [`swipeDirections`](swipedirections.md)：能往哪划走
- [枚举](../enums.md#可以同时选多个的字符串数组)：数组写法的规则
