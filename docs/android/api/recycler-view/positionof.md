---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#getChildAdapterPosition"
---

# `RecyclerView`：`positionOf()` 方法

**`positionOf()`** 方法返回一个格子现在显示的是 [`items`](items.md) 里的第几项。

## 语法

```
positionOf(view)
```

### 参数

**`view`**

一个视图，通常是这个列表的格子。

### 返回值

整数或 `null`。

- 是这个列表的格子、现在正显示着一项：这一项在 `items` 里的下标。
- 不是这个列表的格子，或者这个格子现在没有显示任何项（滚出屏幕后被系统收起来等着复用）：`null`。
- 列表自由时：`null`。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'positionOf': 1 argument required, but only 0 present.`
- `view` 不是视图：`Failed to execute 'positionOf' on 'RecyclerView': parameter 1 is not of type 'View'.`

## 说明

同一个格子先后显示不同的项，所以要知道格子现在是哪一项，在用的时候问，不要在 `bindview` 里记下 `position` 留到以后用。增删项之后，格子显示的项不变、下标会变：`positionOf()` 返回的是新的下标。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 48 };
  cell.addEventListener('click', () => {
    const at = list.positionOf(cell);
    if (at !== null) console.log('点了第', at, '项', list.items[at]);
  });
  e.view = cell;
});
```

**效果**：放进页面后点一项，控制台输出它现在是第几项和它的 id，比如 `点了第 1 项 b`。

## 对应的 Android API

`RecyclerView.getChildAdapterPosition(View)`。Java 没有时返回 `RecyclerView.NO_POSITION`（-1），JS 里是 `null`。

## 参见

- [`viewAt()`](viewat.md)：反过来，从第几项找到格子
