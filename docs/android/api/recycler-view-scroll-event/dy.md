---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.OnScrollListener#onScrolled"
---

# `RecyclerViewScrollEvent`：`dy` 属性

**`dy`** 只读属性是列表这一次竖着滚了多远，单位是 [dp](../units.md)。

## 值

数，可以是小数和负数。

- 只读。给它赋值抛 `TypeError`。
- 是这一次的距离，不是滚到了哪里。要知道从顶上滚了多远，读列表的 [`verticalScrollOffset`](../recycler-view/verticalscrolloffset.md)，或者自己把每一次的 `dy` 加起来。
- 正数表示内容往上移、露出下面的项，和 [`scrollBy()`](../recycler-view/scrollby.md) 的 `dy` 是同一个方向。在 Pixel 6（Android 17）上，`scrollBy(0, 320)` 之后收到的 `dy` 是 `320`。
- 负数表示内容往下移、露出上面的项。
- 系统排完版、看得见的范围变了时，列表也派发一次 `scroll`，这时 `dx` 和 `dy` 都是 0。
- 用 [`new`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = Array.from({ length: 100 }, (_, i) => 'r' + i);
const toolbar = new LinearLayout();
list.addEventListener('scroll', (e) => {
  if (e.dy > 0) toolbar.visibility = 'gone';
  else if (e.dy < 0) toolbar.visibility = 'visible';
});
```

**效果**：格子在 `createview` 里建好、列表放进页面后，往下翻列表时 `toolbar` 隐藏，往回翻时显示。`dy` 是 0 的那几次不改。

## 对应的 Android API

`RecyclerView.OnScrollListener.onScrolled(RecyclerView recyclerView, int dx, int dy)` 的参数 `dy`。Java 是像素，这里换成了 dp。

## 参见

- [`dx`](dx.md)：横着滚了多远
- [`scroll`](../recycler-view/scroll-event.md)
- [`RecyclerViewScrollEvent`](../recycler-view-scroll-event.md)
