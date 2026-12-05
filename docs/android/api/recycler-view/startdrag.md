---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper#startDrag"
---

# `RecyclerView`：`startDrag()` 方法

**`startDrag()`** 方法从一个格子开始拖动排序，不用等长按。它用来做拖把手：格子上的一个小图标，手指按在上面一动就开始拖。

## 语法

```
startDrag(view)
```

### 参数

**`view`**

要拖的格子：这个列表现在显示在屏幕上的一个格子，也就是某次 [`createview`](createview-event.md) 里写进 `e.view` 的视图。

### 返回值

无（`undefined`）。

### 异常

依次检查：参数、列表在不在页面上、是不是这个列表的格子、这一项能不能拖。

**`TypeError`**

- 没传参数：`Failed to execute 'startDrag': 1 argument required, but only 0 present.`
- `view` 不是视图：`Failed to execute 'startDrag' on 'RecyclerView': parameter 1 is not of type 'View'.`

**`DOMException`**

- `InvalidStateError`：列表自由时，`Failed to execute 'startDrag': the view is not attached to an activity`。
- `NotFoundError`：`view` 不是这个列表的格子，`Failed to execute 'startDrag' on 'RecyclerView': the view is not a cell of this list`。
- `InvalidStateError`：这一项不能拖，也就是 [`dragDirections`](dragdirections.md) 是空数组，或者这一项的种类不在 [`dragViewTypes`](dragviewtypes.md) 里，`Failed to execute 'startDrag' on 'RecyclerView': dragging is not enabled for this item`。
- `NotFoundError`：`view` 是这个列表的格子，但现在不在屏幕上，`Failed to execute 'startDrag' on 'RecyclerView': the view is not shown in this list`。

## 说明

- 在拖把手的 [`touchstart`](../view/touchstart-event.md) 监听器里调：系统要求调的时候手指正按在列表上。调完之后手指一动，这一项就跟着拖起来，和长按开始的拖动一样派发 [`itemdragstart`](itemdragstart-event.md) 等事件。
- 通常配合 [`isLongPressDragEnabled`](islongpressdragenabled.md) 写 `false`：只能从拖把手拖，长按格子不拖。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c', 'd'];
list.dragDirections = ['up', 'down'];
list.isLongPressDragEnabled = false;

list.addEventListener('createview', (e) => {
  const row = new LinearLayout();
  row.orientation = 'horizontal';
  row.layout = { width: 'matchParent', height: 56 };
  const title = new TextView();
  title.layout = { width: 0, height: 'matchParent', weight: 1 };
  const handle = new TextView();
  handle.text = '≡';
  handle.layout = { width: 48, height: 'matchParent' };
  handle.addEventListener('touchstart', () => list.startDrag(row));
  row.addView(title);
  row.addView(handle);
  e.view = row;
});
```

**效果**：放进页面后，每一行右边有一个 `≡`。手指按住 `≡` 往上或往下移，这一行跟着拖起来，越过别的行时和它换位置。长按行的其他地方不拖。

## 对应的 Android API

`ItemTouchHelper.startDrag(ViewHolder)`。传的是格子视图本身，不是 `ViewHolder`；不用自己持有 `ItemTouchHelper`。Java 在这一项不能拖时只打一条日志，JS 里抛 `InvalidStateError`。

## 参见

- [`startSwipe()`](startswipe.md)：从拖把手开始划
- [`isLongPressDragEnabled`](islongpressdragenabled.md)
- [拖动排序和滑动删除](../../guides/list-drag-and-swipe.md#用拖把手拖)
