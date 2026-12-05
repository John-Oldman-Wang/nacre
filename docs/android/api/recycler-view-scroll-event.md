---
type: reference
native: androidx.recyclerview.widget.RecyclerView.OnScrollListener
status: partial
---

# `RecyclerViewScrollEvent`

**`RecyclerViewScrollEvent`** 表示列表滚了一段：列表上的 [`scroll`](recycler-view/scroll-event.md) 事件是它。[`dx`](recycler-view-scroll-event/dx.md)、[`dy`](recycler-view-scroll-event/dy.md) 是这一次滚了多远，单位是 [dp](units.md)。

列表没有可以读写的滚动位置，这个事件说的是距离，不是滚到了哪里，见 [`RecyclerView`](recycler-view.md#没有绝对的滚动位置)。别的视图上的 `scroll` 是不带数据的 [`Event`](../../api/event.md)，只有列表上的是这个类。

**继承关系**：[`Event`](../../api/event.md) → `RecyclerViewScrollEvent`

## 构造函数

[`RecyclerViewScrollEvent()`](recycler-view-scroll-event/constructor.md)

创建一个 `RecyclerViewScrollEvent`。列表派发 `scroll` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`dx`](recycler-view-scroll-event/dx.md) <small>只读</small> | 这一次横着滚了多远，dp |
| [`dy`](recycler-view-scroll-event/dy.md) <small>只读</small> | 这一次竖着滚了多远，dp |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](../../api/event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | [`scroll`](recycler-view/scroll-event.md) |

不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = Array.from({ length: 100 }, (_, i) => 'r' + i);
let total = 0;
list.addEventListener('scroll', (e) => {
  total += e.dy;
  console.log('这一次', e.dy, '累计', total);
});
```

**效果**：格子在 `createview` 里建好、列表放进页面后，每滚一段，控制台输出这一次竖着滚的 dp 数和从开始累计的数。在 Pixel 6（Android 17）上，`scrollBy(0, 320)` 之后收到的 `dy` 是 `320`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `rv.addOnScrollListener(listener)` 的 `onScrolled(recyclerView, dx, dy)` | `scroll` 事件 |
| 参数 `dx`、`dy`（像素） | `event.dx`、`event.dy`（dp） |

## 参见

- [`scroll`](recycler-view/scroll-event.md)：什么时候派发
- [`scrollstatechange`](recycler-view/scrollstatechange-event.md)：开始滚、停下
- [`RecyclerView`](recycler-view.md)
