---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#onCreateViewHolder"
---

# `RecyclerViewCreateEvent`：`viewType` 属性

**`viewType`** 属性是列表要的格子的种类。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 列表派发 `createview` 时，它是要显示的那一项在 [`items`](../recycler-view/items.md) 里写的 `viewType`。只写了 id 的项是 `'default'`。
- 同一种 `viewType` 的格子互相复用，不同种的不会。所以监听器按 `viewType` 建不同样子的格子。
- 用 [`new`](constructor.md) 创建时没给，是 `''`。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [{ id: 'top', viewType: 'banner' }, 'a', 'b'];
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: e.viewType === 'banner' ? 160 : 56 };
  e.view = cell;
});
```

**效果**：放进页面后，`top` 那一项的格子 160 dp 高，`a`、`b` 的格子 56 dp 高。

## 对应的 Android API

`Adapter.onCreateViewHolder(ViewGroup parent, int viewType)` 的参数 `viewType`。Java 里是 `getItemViewType()` 返回的整数，这里是 `items` 里写的字符串。

## 参见

- [`RecyclerViewCreateEvent`](../recycler-view-create-event.md)
- [`items`](../recycler-view/items.md)：每一项的 `viewType` 写在哪里
