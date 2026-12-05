---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.OnScrollListener#onScrollStateChanged"
---

# `RecyclerView`：`scrollstatechange` 事件

**`scrollstatechange`** 事件在列表的 [`scrollState`](scrollstate.md) 变了时派发：开始被手指拖、松手后开始滑、停下。

## 语法

```
list.addEventListener('scrollstatechange', (event) => { })
```

## 事件对象

[`Event`](../../../api/event.md)，不带别的字段。新的状态在回调里读 `list.scrollState`。

- 不能取消：`cancelable` 是 `false`。

## 什么时候派发

- `scrollState` 每变一次派发一次：手指按住列表拖动时变成 `'dragging'`，松手后还在滑、或者代码带动画地滚时变成 `'settling'`，停下时变成 `'idle'`。
- 延后一轮派发。回调执行时读到的 `scrollState` 是系统此刻的值，连续变了两次时，前一次的回调读到的可能已经是后一次的值。
- 在 Pixel 6（Android 17）上，`smoothScrollToPosition()` 滚到第 10 项，依次收到两次，读到 `'settling'`、`'idle'`；手指划列表时，读到的里面有 `'dragging'`。

列表停下时要做的事（比如读翻页列表停在了第几页、停下后才加载图片），在这个事件里等 `scrollState` 是 `'idle'` 时做。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.addEventListener('scrollstatechange', () => {
  if (list.scrollState === 'idle') console.log('停下了');
});
```

**效果**：列表放进页面后，每次滚动完全停下，控制台输出 `停下了`。

## 对应的 Android API

`RecyclerView.addOnScrollListener()` 里的 `OnScrollListener.onScrollStateChanged(RecyclerView, int newState)`。新的状态不在事件上，读 `scrollState`。

## 参见

- [`scrollState`](scrollstate.md)
- [`snapPosition`](snapposition.md)：停下后读停在了第几项
- [`scroll`](scroll-event.md)
