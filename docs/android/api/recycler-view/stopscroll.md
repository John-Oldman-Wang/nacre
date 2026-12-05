---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#stopScroll"
---

# `RecyclerView`：`stopScroll()` 方法

**`stopScroll()`** 方法让正在进行的滚动当场停下：手指甩出去之后的滑动，或者 [`smoothScrollBy()`](smoothscrollby.md)、[`smoothScrollToPosition()`](smoothscrolltoposition.md) 的动画。

## 语法

```
stopScroll()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

**`DOMException`**

`InvalidStateError`：列表自由时，`Failed to execute 'stopScroll': the view is not attached to an activity`。

## 说明

调完马上读 [`scrollState`](scrollstate.md)，读到 `'idle'`。之后列表不再滚，停在半路的地方。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = Array.from({ length: 200 }, (_, i) => 'row' + i);

const stop = new TextView();
stop.text = '停';
stop.addEventListener('click', () => {
  list.stopScroll();
  console.log(list.scrollState);
});
```

**效果**：列表和 `stop` 放进页面后，手指甩一下列表，趁它还在滑时点「停」，列表当场停下，控制台输出 `idle`。

## 对应的 Android API

`RecyclerView.stopScroll()`。

## 参见

- [`scrollState`](scrollstate.md)
- [`smoothScrollBy()`](smoothscrollby.md)
