---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.OnScrollListener#onScrolled"
---

# `RecyclerView`：`scroll` 事件

**`scroll`** 事件在列表滚动之后派发，事件对象带着这一次滚了多远。

## 语法

```
list.addEventListener('scroll', (event) => { })
```

## 事件对象

[`RecyclerViewScrollEvent`](../recycler-view-scroll-event.md)，除 `type`、`target` 外带两个只读字段：

**[`dx`](../recycler-view-scroll-event/dx.md)**

这一次横着滚了多远，[dp](../units.md)。正数是内容往左走（看到右边的项），负数相反。

**[`dy`](../recycler-view-scroll-event/dy.md)**

这一次竖着滚了多远，dp。正数是内容往上走（看到下面的项），负数相反。

- 不能取消：`cancelable` 是 `false`。

## 什么时候派发

- 列表滚了，不管是手指划的、甩出去还在滑的，还是代码调 [`scrollBy()`](scrollby.md)、[`smoothScrollBy()`](smoothscrollby.md) 等方法滚的。滚动的过程中系统每滚一步派发一次，`dx`、`dy` 是这一步的距离。
- 系统排完版、看得见的范围变了时也派发，这时 `dx`、`dy` 都是 `0`。比如列表刚放进页面排出第一屏、[`scrollToPosition()`](scrolltoposition.md) 跳过去之后、增删了项之后。
- 延后一轮派发：`scrollBy()` 返回时事件还没到，回调在当前这段代码执行完之后执行。回调执行时读到的滚动位置是系统此刻的，不一定是派发时的。
- 列表上的 `scroll` 是 `RecyclerViewScrollEvent`；别的视图上的 [`scroll`](../view/scroll-event.md) 是不带字段的 `Event`。

在 Pixel 6（Android 17）上，`scrollBy(0, 320)` 之后收到一个 `dx` 是 `0`、`dy` 是 `320` 的 `scroll`。

## 示例

```js
const list = new RecyclerView();
const lm = new LinearLayoutManager();
list.layoutManager = lm;
let loading = false;

list.addEventListener('scroll', (e) => {
  if (e.dy <= 0 || loading) return;
  const last = lm.lastVisibleItemPosition;
  if (last !== null && last >= list.items.length - 5) {
    loading = true;
    console.log('加载下一页');
  }
});
```

**效果**：列表放进页面后，往下滚到离末尾还剩 5 项以内时，控制台输出一次 `加载下一页`。往上滚不触发。加载完要把 `loading` 写回 `false`。

## 对应的 Android API

`RecyclerView.addOnScrollListener()` 里的 `OnScrollListener.onScrolled(RecyclerView, int dx, int dy)`。Java 的 `dx`、`dy` 是像素，这里是 dp。不用建监听器对象，直接 `addEventListener('scroll', …)`。

## 参见

- [`scrollstatechange`](scrollstatechange-event.md)：开始滚、停下
- [`RecyclerViewScrollEvent`](../recycler-view-scroll-event.md)
- [做一个列表](../../guides/lists.md#快到底时加载更多)
