---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#isItemViewSwipeEnabled"
---

# `RecyclerView`：`isItemViewSwipeEnabled` 属性

**`isItemViewSwipeEnabled`** 属性表示手指在一项上横着划是否就开始划它。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`。
- `true`：[`swipeDirections`](swipedirections.md) 不是空数组时，手指在一项（这一种在 [`swipeViewTypes`](swipeviewtypes.md) 里）上往这个方向划，就开始划。
- `false`：手指直接划不动。只有在拖把手的 `touchstart` 里调 [`startSwipe()`](startswipe.md) 才开始。

### 写错时

不报错。值按 JS 的真假值转换。

## 示例

```js
const list = new RecyclerView();
list.swipeDirections = ['left'];
list.isItemViewSwipeEnabled = false;
console.log(list.isItemViewSwipeEnabled);
```

**结果**：控制台输出 `false`。放进页面后，手指在项上往左划，项不动。

## 对应的 Android API

`ItemTouchHelper.Callback.isItemViewSwipeEnabled()`。Java 要继承 `Callback` 覆写它，JS 里是列表上的一个状态。

## 参见

- [`startSwipe()`](startswipe.md)：从拖把手开始划
- [`swipeDirections`](swipedirections.md)
