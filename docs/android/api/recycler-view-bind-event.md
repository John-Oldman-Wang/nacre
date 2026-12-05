---
type: reference
native: androidx.recyclerview.widget.RecyclerView.Adapter
status: partial
---

# `RecyclerViewBindEvent`

**`RecyclerViewBindEvent`** 表示列表要把一项显示在一个格子里：列表上的 [`bindview`](recycler-view/bindview-event.md) 事件是它。监听器按 [`id`](recycler-view-bind-event/id.md) 找到这一项的数据，设到格子 [`view`](recycler-view-bind-event/view.md) 上。

同一个格子会先后显示不同的项，每换一项派发一次，见 [`RecyclerView`](recycler-view.md#格子建填复用)。

**继承关系**：[`Event`](../../api/event.md) → `RecyclerViewBindEvent`

## 构造函数

[`RecyclerViewBindEvent()`](recycler-view-bind-event/constructor.md)

创建一个 `RecyclerViewBindEvent`。列表派发 `bindview` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`view`](recycler-view-bind-event/view.md) <small>只读</small> | 要填的格子 |
| [`id`](recycler-view-bind-event/id.md) <small>只读</small> | 要显示的那一项的 id |
| [`position`](recycler-view-bind-event/position.md) <small>只读</small> | 那一项在 `items` 里的下标 |
| [`viewType`](recycler-view-bind-event/viewtype.md) <small>只读</small> | 那一项的种类 |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](../../api/event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | [`bindview`](recycler-view/bindview-event.md) |

不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。

## 示例

```js
/** @type {Map<string, string>} */
const titles = new Map([['n1', '第一条'], ['n2', '第二条']]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...titles.keys()];
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 48 };
  e.view = cell;
});
list.addEventListener('bindview', (e) => {
  console.log(e instanceof RecyclerViewBindEvent, e.id, e.position, e.viewType);
  if (e.view instanceof TextView) e.view.text = titles.get(String(e.id)) ?? '';
});
```

**效果**：放进页面后，控制台先输出 `true n1 0 default`，再输出 `true n2 1 default`；两个格子分别显示「第一条」「第二条」。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `Adapter.onBindViewHolder(holder, position)` | `bindview` 事件 |
| `holder.itemView` | `event.view` |
| 参数 `position` | `event.position` |
| `getItemViewType(position)` | `event.viewType` |
| 用 `position` 去自己的数据里查 | `event.id` |

## 参见

- [`bindview`](recycler-view/bindview-event.md)：什么时候派发
- [`RecyclerViewCreateEvent`](recycler-view-create-event.md)：建格子的事件对象
- [`RecyclerView`](recycler-view.md)
