---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#getItemDecorationAt"
---

# `RecyclerView`：`itemDecorations` 属性

**`itemDecorations`** 属性是当前加在这个列表上的所有项装饰，按添加顺序排列。

## 值

只读的冻结数组 `readonly RecyclerViewItemDecoration[]`，默认为空数组 `[]`。

- 可读：是。视图自由时也能读。
- 可写：否。通过 [`addItemDecoration()`](additemdecoration.md) 和 [`removeItemDecoration()`](removeitemdecoration.md) 修改。
- 在列表装饰列表未变化时，每次读取返回同一个数组实例。

## 示例

```js
const list = new RecyclerView();
const decor = new RecyclerViewItemDecoration({ offsets: { bottom: 8 } });
list.addItemDecoration(decor);
console.log(list.itemDecorations.length);
```

**结果**：控制台输出 `1`。

## 对应的 Android API

`RecyclerView.getItemDecorationCount()` 与 `RecyclerView.getItemDecorationAt()`。

## 参见

- [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md)：项装饰类
- [`addItemDecoration()`](additemdecoration.md)：添加项装饰
- [`removeItemDecoration()`](removeitemdecoration.md)：移除项装饰
