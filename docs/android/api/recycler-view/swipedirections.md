---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#getMovementFlags"
---

# `RecyclerView`：`swipeDirections` 属性

**`swipeDirections`** 属性列出列表里的项能往哪几个方向划走。不是空数组时，用户按住一项往这个方向划出去，这一项就从列表里删掉。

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
- 默认值：`[]`：项不能划走。
- 竖着的列表写 `['left']`、`['right']` 或两个都写。
- 哪几种项能划，由 [`swipeViewTypes`](swipeviewtypes.md) 决定。
- 怎么开始划：[`isItemViewSwipeEnabled`](isitemviewswipeenabled.md) 是 `true`（默认）时手指在一项上划就开始；也可以在拖把手上调 [`startSwipe()`](startswipe.md)。
- 划的过程中派发 [`itemswipestart`](itemswipestart-event.md)、[`itemswipemove`](itemswipemove-event.md)，划出去时派发 [`itemdismiss`](itemdismiss-event.md)，最后派发 [`itemswipeend`](itemswipeend-event.md)。`itemdismiss` 没有被取消时，运行时把这一项从 [`items`](items.md) 里删掉，下面的项跟上来。
- 在 Pixel 6（Android 17）上用手指试：慢慢划到一半松手，这一项弹回来，不派发 `itemdismiss`；快速一甩，这一项被划走。往左、往右划，`itemdismiss` 报的方向都对。

### 写错时

- 有一个不认识的名字：不抛异常，控制台输出一条警告，列出全部可用的名字，整个数组都不生效，属性保持原来的值。比如 `[Nacre] swipeDirections has no value "away"; expected one of: up / down / left / right / start / end, ignored`。
- 不是能迭代的对象（比如只写 `'left'`，或者 `null`）：抛 `TypeError`，比如 `swipeDirections: expected an array, got "left"`。

## 示例

```js
/** @type {Map<string, string>} */
const mails = new Map([['m1', '会议纪要'], ['m2', '周报'], ['m3', '发票']]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...mails.keys()];
list.swipeDirections = ['left', 'right'];
list.addEventListener('itemdismiss', (e) => {
  mails.delete(String(e.id));
});
```

**效果**：放进页面后，一项往左或往右划出去就消失，下面的项跟上来；`mails` 里的数据同时删掉。

## 对应的 Android API

`ItemTouchHelper.Callback.getMovementFlags()` 返回值里划走的那一半（`makeMovementFlags(dragFlags, swipeFlags)` 的 `swipeFlags`）。Java 要在 `onSwiped()` 里自己删数据、调 `notifyItemRemoved()`；JS 里运行时直接从 `items` 里删掉这一项。

## 参见

- [拖动排序和滑动删除](../../guides/list-drag-and-swipe.md)
- [`dragDirections`](dragdirections.md)：能往哪拖
- [`itemdismiss`](itemdismiss-event.md)：一项被划走
