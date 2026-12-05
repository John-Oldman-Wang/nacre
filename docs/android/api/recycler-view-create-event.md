---
type: reference
native: androidx.recyclerview.widget.RecyclerView.Adapter
status: partial
---

# `RecyclerViewCreateEvent`

**`RecyclerViewCreateEvent`** 表示列表要一个新的格子：列表上的 [`createview`](recycler-view/createview-event.md) 事件是它。监听器建一个视图，写进它的 [`view`](recycler-view-create-event/view.md)，这个视图就成为列表的一个格子。

格子是列表里显示一项的视图，由 JS 建，见 [`RecyclerView`](recycler-view.md#格子建填复用)。[`viewType`](recycler-view-create-event/viewtype.md) 说明要的是哪一种格子。

**继承关系**：[`Event`](../../api/event.md) → `RecyclerViewCreateEvent`

## 构造函数

[`RecyclerViewCreateEvent()`](recycler-view-create-event/constructor.md)

创建一个 `RecyclerViewCreateEvent`。列表派发 `createview` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性，最常用的是 `type` 和 `target`。

| 属性 | 说明 |
| --- | --- |
| [`viewType`](recycler-view-create-event/viewtype.md) <small>只读</small> | 要哪一种格子 |
| [`view`](recycler-view-create-event/view.md) | 格子：监听器把建好的视图写进来 |

`view` 是这一组事件里唯一能写的字段。这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](../../api/event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | [`createview`](recycler-view/createview-event.md) |

不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b'];
list.addEventListener('createview', (e) => {
  console.log(e instanceof RecyclerViewCreateEvent, e.viewType, e.view);
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 48 };
  e.view = cell;
});
```

**效果**：列表放进页面、要建第一个格子时，控制台输出 `true default null`：`view` 一开始是 `null`，监听器写进去的 `TextView` 成为格子。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `Adapter.onCreateViewHolder(parent, viewType)` | `createview` 事件 |
| 参数 `viewType`（整数） | `event.viewType`（字符串） |
| 返回的 `ViewHolder` | 写进 `event.view` 的视图 |

## 参见

- [`createview`](recycler-view/createview-event.md)：什么时候派发
- [`RecyclerViewBindEvent`](recycler-view-bind-event.md)：紧接着的 `bindview` 的事件对象
- [`RecyclerView`](recycler-view.md)
