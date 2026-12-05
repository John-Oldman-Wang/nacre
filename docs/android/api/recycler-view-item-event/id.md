---
type: reference
---

# `RecyclerViewItemEvent`：`id` 属性

**`id`** 只读属性是被拖或者被划的那一项的 id。

## 值

字符串、整数，或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 列表派发拖动、划动的事件时，是那一项在 [`items`](../recycler-view/items.md) 里的 id，类型和写进去的一样。
- 同一次拖动的所有事件，`id` 都是同一个：拖动中换了位置，`id` 不变。
- 格子开始拖动、划动时没有显示任何一项，是 `null`。
- 用 [`new`](constructor.md) 创建时没给，是 `null`。给了什么就是什么，不检查。

## 示例

```js
/** @type {Map<string, string>} */
const names = new Map([['a', '早会'], ['b', '周报'], ['c', '复盘']]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...names.keys()];
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragend', (e) => {
  console.log('挪了', names.get(String(e.id)), '现在的顺序', list.items.join(','));
});
```

**效果**：格子在 `createview` 里建好、列表放进页面后，用户把「早会」拖到最后再松手，控制台输出 `挪了 早会 现在的顺序 b,c,a`。

## 对应的 Android API

没有直接对应的。Java 的回调只给 `ViewHolder`，要自己从它的位置去数据里查；这里事件直接带着 `items` 里写的 id。

## 参见

- [`RecyclerViewItemEvent`](../recycler-view-item-event.md)
- [`items`](../recycler-view/items.md)
