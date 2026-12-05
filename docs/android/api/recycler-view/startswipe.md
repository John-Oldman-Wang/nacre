---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper#startSwipe"
---

# `RecyclerView`：`startSwipe()` 方法

**`startSwipe()`** 方法从一个格子开始划，不用等手指在格子上划出一段距离。它用来做拖把手：手指按在格子的某个位置上，一动就开始划。

## 语法

```
startSwipe(view)
```

### 参数

**`view`**

要划的格子：这个列表现在显示在屏幕上的一个格子。

### 返回值

无（`undefined`）。

### 异常

依次检查：参数、列表在不在页面上、是不是这个列表的格子、这一项能不能划。

**`TypeError`**

- 没传参数：`Failed to execute 'startSwipe': 1 argument required, but only 0 present.`
- `view` 不是视图：`Failed to execute 'startSwipe' on 'RecyclerView': parameter 1 is not of type 'View'.`

**`DOMException`**

- `InvalidStateError`：列表自由时，`Failed to execute 'startSwipe': the view is not attached to an activity`。
- `NotFoundError`：`view` 不是这个列表的格子，`Failed to execute 'startSwipe' on 'RecyclerView': the view is not a cell of this list`。
- `InvalidStateError`：这一项不能划，也就是 [`swipeDirections`](swipedirections.md) 是空数组，或者这一项的种类不在 [`swipeViewTypes`](swipeviewtypes.md) 里，`Failed to execute 'startSwipe' on 'RecyclerView': swiping is not enabled for this item`。
- `NotFoundError`：`view` 是这个列表的格子，但现在不在屏幕上，`Failed to execute 'startSwipe' on 'RecyclerView': the view is not shown in this list`。

## 说明

- 在拖把手的 [`touchstart`](../view/touchstart-event.md) 监听器里调：系统要求调的时候手指正按在列表上。调完之后手指往能划的方向移，这一项就跟着划，和直接划一样派发 [`itemswipestart`](itemswipestart-event.md) 等事件，划出去够远就被删掉。
- 通常配合 [`isItemViewSwipeEnabled`](isitemviewswipeenabled.md) 写 `false`：只能从拖把手划。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.swipeDirections = ['left'];
list.isItemViewSwipeEnabled = false;

list.addEventListener('createview', (e) => {
  const row = new LinearLayout();
  row.orientation = 'horizontal';
  row.layout = { width: 'matchParent', height: 56 };
  const grip = new TextView();
  grip.text = '⋮';
  grip.layout = { width: 48, height: 'matchParent' };
  grip.addEventListener('touchstart', () => list.startSwipe(row));
  row.addView(grip);
  e.view = row;
});
```

**效果**：放进页面后，手指按在一行左边的 `⋮` 上往左划，这一行被划走、删掉；在行的其他地方划不动。

## 对应的 Android API

`ItemTouchHelper.startSwipe(ViewHolder)`。传的是格子视图本身，不是 `ViewHolder`。Java 在这一项不能划时只打一条日志，JS 里抛 `InvalidStateError`。

## 参见

- [`startDrag()`](startdrag.md)：从拖把手开始拖
- [`isItemViewSwipeEnabled`](isitemviewswipeenabled.md)
