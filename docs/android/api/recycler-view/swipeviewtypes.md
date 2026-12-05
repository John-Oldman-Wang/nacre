---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#getMovementFlags"
---

# `RecyclerView`：`swipeViewTypes` 属性

**`swipeViewTypes`** 属性列出哪几种项能划走。种类是 [`items`](items.md) 里每一项的 `viewType`。

## 值

字符串数组，或者 `null`。

- 可读：是。读回的是冻结的数组。
- 可写：是。视图自由时也能写。数组的每个元素按 `String()` 转成字符串。`undefined` 和 `null` 一样。
- 默认值：`null`：所有种类的项都能划。
- 写数组时，只有 `viewType` 在数组里的项能划。只写 id 的项种类是 `'default'`。
- 只在 [`swipeDirections`](swipedirections.md) 不是空数组时有用。
- 不在数组里的那种项，手指划不动，对它调 [`startSwipe()`](startswipe.md) 抛 `InvalidStateError`。

### 写错时

不是能迭代的对象，也不是 `null`（比如只写 `'mail'`）：抛 `TypeError`，比如 `swipeViewTypes: expected an array, got "mail"`。值不变。

## 示例

```js
const list = new RecyclerView();
list.items = [{ id: 'notice', viewType: 'pinned' }, 'm1', 'm2'];
list.swipeDirections = ['left'];
list.swipeViewTypes = ['default'];
```

**效果**：放进页面后，`m1`、`m2` 能往左划走，置顶的 `notice` 划不动。

## 对应的 Android API

在 `ItemTouchHelper.Callback.getMovementFlags()` 里按 `viewHolder.getItemViewType()` 返回不同的 `swipeFlags`。JS 里按种类列出来，运行时照着回答系统。

## 参见

- [`dragViewTypes`](dragviewtypes.md)：哪几种项能拖
- [`items`](items.md)：`viewType` 写在哪
