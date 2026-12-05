---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#onCreateViewHolder"
---

# `RecyclerViewCreateEvent`：`view` 属性

**`view`** 属性是新的格子。`createview` 的监听器把建好的视图写进来，列表拿它当格子。

## 值

一个视图，或者 `null`。

- 可读：是。
- 可写：是。这是列表事件里唯一能写的字段。写 `undefined` 等于写 `null`。
- 列表派发 `createview` 时，一开始是 `null`。
- 监听器执行完时它是一个视图：这个视图成为列表的格子，[`parent`](../view/parent.md) 是列表，接着为它派发 [`bindview`](../recycler-view/bindview-event.md)。
- 监听器执行完时它还是 `null`，或者写进去的视图又被放进了别处：控制台输出一条警告，这一项是空的，见 [`createview`](../recycler-view/createview-event.md)。
- 几个监听器都写了时，以最后写的为准。
- 用 [`new`](constructor.md) 创建时没给，是 `null`。

### 写错时

- 不是视图：抛 `TypeError`，`Failed to set the 'view' property on 'RecyclerViewCreateEvent': the value is not of type 'View'.`
- 已经有父视图的视图，或者是某个页面的 `contentView`：抛 `DOMException`，名字是 `HierarchyRequestError`，`Failed to set the 'view' property on 'RecyclerViewCreateEvent': the view already has a parent`。列表已有的格子也有父视图，同样抛。

抛了之后值不变。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.textSize = 16;
  cell.layout = { width: 'matchParent', height: 56 };
  e.view = cell;
});
```

**效果**：放进页面后，列表每要一个新格子，就建一个 56 dp 高、撑满列表宽度的 `TextView`。

```js
const box = new LinearLayout();
const inside = new TextView();
box.addView(inside);
const event = new RecyclerViewCreateEvent('createview');
try {
  event.view = inside;
} catch (err) {
  console.log(err instanceof DOMException, err.name, event.view);
}
```

**结果**：控制台输出 `true HierarchyRequestError null`。`inside` 已经在 `box` 里，不能当格子。

## 对应的 Android API

`Adapter.onCreateViewHolder()` 的返回值。Java 返回一个包着视图的 `ViewHolder`，这里直接把视图写进 `view`。

## 参见

- [`RecyclerViewCreateEvent`](../recycler-view-create-event.md)
- [`createview`](../recycler-view/createview-event.md)：没给视图时怎样
- [`layout`](../view/layout.md)：格子的宽、高、外边距写在这里
