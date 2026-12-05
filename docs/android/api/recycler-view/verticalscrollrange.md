---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#computeVerticalScrollRange"
---

# `RecyclerView`：`verticalScrollRange` 只读属性

**`verticalScrollRange`** 只读属性是列表的内容竖着一共有多长，单位是 [dp](../units.md)。

## 值

数，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 视图自由时是 `null`。
- 格子一样高时是准的。在 Pixel 6（Android 17）上，100 项、每项 64 dp 的竖着的列表读到 `6400`。
- 格子高矮不一时，它是按排出来的那几格估的。怎么估由排列方式的 [`smoothScrollbarEnabled`](../linear-layout-manager/smoothscrollbarenabled.md) 决定。
- 横着的列表上是 `0`。
- 没有变化的事件。增删项、滚动之后重新读。

## 示例

```js
const list = new RecyclerView();
list.addEventListener('layoutchange', () => {
  console.log(list.verticalScrollRange, list.verticalScrollExtent);
});
```

**效果**：列表放进页面、每次排版之后，控制台输出内容的总长和看得见的长度，单位 dp。

## 对应的 Android API

`RecyclerView.computeVerticalScrollRange()`。Java 返回像素，这里换成了 dp。

## 参见

- [`verticalScrollOffset`](verticalscrolloffset.md)、[`verticalScrollExtent`](verticalscrollextent.md)
