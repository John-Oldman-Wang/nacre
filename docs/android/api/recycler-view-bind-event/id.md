---
type: reference
---

# `RecyclerViewBindEvent`：`id` 属性

**`id`** 只读属性是要显示的那一项的 id。

## 值

字符串或整数。

- 只读。给它赋值抛 `TypeError`。
- 列表派发 `bindview` 时，它和 [`items`](../recycler-view/items.md) 里写的 id 一样：写的是字符串就是字符串，写的是整数就是整数。`'1'` 和 `1` 是两个不同的 id，读到的类型和写进去的一致。
- 按它去 App 自己存的数据里找这一项的内容。id 不随增删变，比 [`position`](position.md) 可靠。
- 用 [`new`](constructor.md) 创建时没给，是 `null`。给了什么就是什么，不检查。

## 示例

```js
/** @type {Map<number, string>} */
const users = new Map([[101, '小王'], [102, '小李']]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...users.keys()];
list.addEventListener('bindview', (e) => {
  if (typeof e.id !== 'number' || !(e.view instanceof TextView)) return;
  e.view.text = users.get(e.id) ?? '';
});
```

**效果**：`createview` 里建的格子是 `TextView`、列表放进页面后，两个格子分别显示「小王」「小李」。`items` 里写的是整数，`e.id` 也是整数，可以直接拿去 `Map` 里查。

## 对应的 Android API

没有直接对应的。Java 的 `onBindViewHolder()` 只给 `position`，要自己拿它去数据里查；这里事件直接带着 `items` 里写的 id。

## 参见

- [`RecyclerViewBindEvent`](../recycler-view-bind-event.md)
- [`items`](../recycler-view/items.md)：id 的写法
