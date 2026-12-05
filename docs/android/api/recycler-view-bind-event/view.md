---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#onBindViewHolder"
---

# `RecyclerViewBindEvent`：`view` 属性

**`view`** 只读属性是要填的格子：之前某次 [`createview`](../recycler-view/createview-event.md) 里建的那个视图。

## 值

一个视图，或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 列表派发 `bindview` 时一定是一个视图，就是 `createview` 里写进去的那个对象，可以用 `===` 和自己存着的视图比较。
- 同一个格子会先后显示不同的项：滚动时，一个格子滚出屏幕，又被拿来显示同一种的另一项，这时的 `view` 和上一次是同一个对象，`id` 不同。
- 类型是 `View`。要用 `TextView` 这类子类的属性，先用 `instanceof` 判断，或者在 `createview` 时把格子和它的子视图记在一个 `WeakMap` 里。
- 用 [`new`](constructor.md) 创建时没给，是 `null`。

## 示例

```js
/** @type {WeakMap<View, TextView>} */
const labels = new WeakMap();
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.addEventListener('createview', (e) => {
  const row = new LinearLayout();
  row.layout = { width: 'matchParent', height: 56 };
  const label = new TextView();
  row.addView(label);
  labels.set(row, label);
  e.view = row;
});
list.addEventListener('bindview', (e) => {
  const label = e.view === null ? undefined : labels.get(e.view);
  if (label !== undefined) label.text = String(e.id);
});
```

**效果**：放进页面后，每个格子是一个 `LinearLayout`，里面的 `TextView` 显示这一项的 id。填格子时从 `labels` 里直接拿到子视图，不用每次去 `children` 里找。

## 对应的 Android API

`Adapter.onBindViewHolder(ViewHolder holder, int position)` 的 `holder.itemView`。没有 `ViewHolder`：格子就是这个视图，它的子视图自己记。

## 参见

- [`RecyclerViewBindEvent`](../recycler-view-bind-event.md)
- [`RecyclerViewCreateEvent`：`view`](../recycler-view-create-event/view.md)：格子是从哪来的
