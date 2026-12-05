---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#computeVerticalScrollExtent"
---

# `RecyclerView`：`verticalScrollExtent` 只读属性

**`verticalScrollExtent`** 只读属性是列表竖着看得见的长度，单位是 [dp](../units.md)。

## 值

数，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 视图自由时是 `null`。
- 内容比列表长时，它比 [`verticalScrollRange`](verticalscrollrange.md) 小，两者的比就是滚动条的滑块占整条的比例。
- 格子高矮不一时，它是按排出来的那几格估的。
- 没有变化的事件。列表的大小变了时派发 [`layoutchange`](../view/layoutchange-event.md)，在它的监听器里重新读。

## 示例

```js
const list = new RecyclerView();
list.addEventListener('layoutchange', () => {
  const range = list.verticalScrollRange;
  const extent = list.verticalScrollExtent;
  if (range === null || extent === null || range === 0) return;
  console.log('滑块占', Math.round((extent / range) * 100) + '%');
});
```

**效果**：列表放进页面、排版之后，控制台输出滑块该占滚动条的百分比。

## 对应的 Android API

`RecyclerView.computeVerticalScrollExtent()`。Java 返回像素，这里换成了 dp。

## 参见

- [`verticalScrollOffset`](verticalscrolloffset.md)、[`verticalScrollRange`](verticalscrollrange.md)
