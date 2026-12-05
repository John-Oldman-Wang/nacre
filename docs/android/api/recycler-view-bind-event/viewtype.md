---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#getItemViewType"
---

# `RecyclerViewBindEvent`：`viewType` 属性

**`viewType`** 只读属性是要显示的那一项的种类。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 列表派发 `bindview` 时，是这一项在 [`items`](../recycler-view/items.md) 里写的 `viewType`，只写了 id 的项是 `'default'`。
- 格子是按种类建、按种类复用的，所以 [`view`](view.md) 一定是这个种类的 `createview` 里建的格子。
- 用 [`new`](constructor.md) 创建时没给，是 `''`。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [{ id: 'g1', viewType: 'header' }, 'a', 'b'];
list.addEventListener('bindview', (e) => {
  if (!(e.view instanceof TextView)) return;
  e.view.text = e.viewType === 'header' ? '分组 ' + String(e.id) : '项 ' + String(e.id);
});
```

**效果**：`createview` 里建的格子是 `TextView`、列表放进页面后，第一项显示「分组 g1」，后两项显示「项 a」「项 b」。

## 对应的 Android API

`Adapter.getItemViewType(int position)` 的返回值，这里是字符串，不是整数。Java 的 `onBindViewHolder()` 不直接给它，要从 `holder.getItemViewType()` 取。

## 参见

- [`RecyclerViewBindEvent`](../recycler-view-bind-event.md)
- [`RecyclerViewCreateEvent`：`viewType`](../recycler-view-create-event/viewtype.md)
