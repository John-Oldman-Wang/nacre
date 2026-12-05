---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#setLayoutManager"
---

# `RecyclerView`：`layoutManager` 属性

**`layoutManager`** 属性是列表的排列方式：项排成一列或一行、排成网格，还是排成瀑布流。

## 值

下面几种之一：

| 取值 | 效果 |
| --- | --- |
| 一个 [`LinearLayoutManager`](../linear-layout-manager.md) | 一项接一项排成一列（竖着）或一行（横着） |
| 一个 [`GridLayoutManager`](../grid-layout-manager.md) | 排成网格，一行几格 |
| 一个 [`StaggeredGridLayoutManager`](../staggered-grid-layout-manager.md) | 排成瀑布流：分几列，每一项放进当前最短的那一列 |
| `null` | 什么都不排，列表是空白的 |

- 可读：是。读回的是写进去的那个对象。
- 可写：是。视图自由时也能写。`undefined` 和 `null` 一样。
- 默认值：`null`。不写排列方式，项不会显示出来。
- 一个排列方式同一时刻只能给一个列表用：它上面的页面值（看得见的是第几项）说的是那个列表。把它换下来（给列表写别的排列方式或 `null`）之后，才能给别的列表。
- 列表在页面上时换排列方式，项按新的方式重新排。改排列方式自己的属性（比如 `orientation`、`spanCount`），列表当场按新的值重新排，滚动位置不丢。
- 列表从页面上拿下来再放回去，滚动位置还在原来的地方。

### 写错时

- 不是三种排列方式之一（比如一个普通对象）：抛 `TypeError`，`Failed to set the 'layoutManager' property on 'RecyclerView': the value is not a LinearLayoutManager, GridLayoutManager or StaggeredGridLayoutManager.`
- 这个排列方式正在给另一个列表用：抛 `DOMException`，名字是 `InvalidStateError`，`Failed to set the 'layoutManager' property on 'RecyclerView': the layout manager is used by another RecyclerView`。

抛了之后值不变。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new GridLayoutManager({ spanCount: 3 });
console.log(list.layoutManager instanceof LinearLayoutManager);
```

**结果**：控制台输出 `true`：`GridLayoutManager` 是 `LinearLayoutManager` 的子类。放进页面后，项排成三列的网格。

```js
const first = new RecyclerView();
const second = new RecyclerView();
const shared = new LinearLayoutManager();
first.layoutManager = shared;
try {
  second.layoutManager = shared;
} catch (err) {
  console.log(err instanceof DOMException, err.name);
}
first.layoutManager = null;
second.layoutManager = shared;
console.log(second.layoutManager === shared);
```

**结果**：控制台先输出 `true InvalidStateError`，再输出 `true`。第一个列表放开之后，第二个列表才能用它。

## 对应的 Android API

`RecyclerView.setLayoutManager()` 和 `getLayoutManager()`。Java 的排列方式建的时候要传 `Context`，JS 里用 options 建，不传 `Context`。

## 参见

- [`LinearLayoutManager`](../linear-layout-manager.md)、[`GridLayoutManager`](../grid-layout-manager.md)、[`StaggeredGridLayoutManager`](../staggered-grid-layout-manager.md)
- [做一个列表](../../guides/lists.md#排成网格)
