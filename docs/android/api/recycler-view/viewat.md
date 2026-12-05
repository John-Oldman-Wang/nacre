---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#findViewHolderForAdapterPosition"
---

# `RecyclerView`：`viewAt()` 方法

**`viewAt()`** 方法返回 [`items`](items.md) 里第几项现在显示在哪个格子里。

## 语法

```
viewAt(position)
```

### 参数

**`position`**

那一项在 `items` 里的下标，整数。小数向零取整。

### 返回值

一个视图或 `null`。

- 这一项现在排出来了：显示它的那个格子，也就是某次 [`createview`](createview-event.md) 里写进 `e.view` 的视图。
- 这一项没排出来（不在屏幕上，或者超出了 `items` 的范围）：`null`。负数也是 `null`。
- [`createview`](createview-event.md) 里没给视图、空着的那一项：`null`。
- 列表自由时：`null`。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'viewAt': 1 argument required, but only 0 present.`
- `position` 不是有限的数：比如 `viewAt: expected a finite number, got "x"`。

## 说明

返回的格子随滚动变化：滚动之后同一个 `position` 可能是另一个格子，或者变成 `null`。用的时候再问，不要存下来。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.addEventListener('layoutchange', () => {
  const first = list.viewAt(0);
  if (first instanceof TextView) console.log(first.text);
});
```

**效果**：列表放进页面、`createview` 里建的是 `TextView` 时，每次排版之后控制台输出第 0 项的格子上的文字。

## 对应的 Android API

`RecyclerView.findViewHolderForAdapterPosition(int)` 拿到 `ViewHolder`，再取它的 `itemView`。JS 里直接返回格子视图，没有时是 `null`。

## 参见

- [`positionOf()`](positionof.md)：反过来，从格子找到第几项
