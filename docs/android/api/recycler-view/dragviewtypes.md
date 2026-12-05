---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#getMovementFlags"
---

# `RecyclerView`：`dragViewTypes` 属性

**`dragViewTypes`** 属性列出哪几种项能拖。种类是 [`items`](items.md) 里每一项的 `viewType`。

## 值

字符串数组，或者 `null`。

- 可读：是。读回的是冻结的数组。
- 可写：是。视图自由时也能写。数组的每个元素按 `String()` 转成字符串。`undefined` 和 `null` 一样。
- 默认值：`null`：所有种类的项都能拖。
- 写数组时，只有 `viewType` 在数组里的项能拖。只写 id 的项种类是 `'default'`。
- 只在 [`dragDirections`](dragdirections.md) 不是空数组时有用。
- 不在数组里的那种项，长按不会开始拖，对它调 [`startDrag()`](startdrag.md) 抛 `InvalidStateError`。

### 写错时

不是能迭代的对象，也不是 `null`（比如只写 `'header'`）：抛 `TypeError`，比如 `dragViewTypes: expected an array, got "header"`。值不变。

## 示例

```js
const list = new RecyclerView();
list.items = [{ id: 'h', viewType: 'header' }, 'a', 'b', 'c'];
list.dragDirections = ['up', 'down'];
list.dragViewTypes = ['default'];
console.log(list.dragViewTypes?.join(','));
```

**结果**：控制台输出 `default`。放进页面后，`a`、`b`、`c` 能长按拖动，标题 `h` 不能。

## 对应的 Android API

在 `ItemTouchHelper.Callback.getMovementFlags()` 里按 `viewHolder.getItemViewType()` 返回不同的 `dragFlags`。JS 里按种类列出来，运行时照着回答系统。

## 参见

- [`swipeViewTypes`](swipeviewtypes.md)：哪几种项能划走
- [`items`](items.md)：`viewType` 写在哪
