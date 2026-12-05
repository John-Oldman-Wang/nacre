---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#notifyItemChanged"
---

# `RecyclerView`：`rebindItems()` 方法

**`rebindItems()`** 方法告诉列表：这几项的 id 没变，内容变了。列表在它们现在的格子上重新派发 [`bindview`](bindview-event.md)。

## 语法

```
rebindItems(ids)
```

### 参数

**`ids`**

一个数组（或者别的能迭代的对象），里面是内容变了的那几项的 id。每个 id 都要在 [`items`](items.md) 里。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'rebindItems': 1 argument required, but only 0 present.`
- `ids` 不是能迭代的对象（比如只传一个字符串 `'a'`）：`rebindItems: expected an array, got "a"`。
- 某个 id 不是字符串也不是整数：比如 `rebindItems: ids must be strings or integers, got null`。

**`DOMException`**

`NotFoundError`：某个 id 不在 `items` 里，比如 `Failed to execute 'rebindItems' on 'RecyclerView': there is no item with id "nope"`。

## 说明

- 只为现在排出来的那几项派发 `bindview`，用的还是它们原来的格子，不换格子，不带淡入淡出的动画。没排出来的项，等它滚进屏幕时本来就会派发 `bindview`。
- 列表的数据只有 id。只改了 App 自己存的数据、不调这个方法，屏幕上显示的不会变。
- 列表自由时也可以调，不抛异常：
  - 列表放进过页面、又拿下来了：它下次放回页面时，这几项重新填。
  - 列表从没放进过页面：什么都不做，放进页面时每一项本来就会填一次。
- 在 `bindview` 的监听器里也可以调：系统等这一次排完再重新填。
- 一项挪了位置时，它的格子不重新派发 `bindview`。格子上显示了「第几项」这类跟着位置变的内容，挪动之后对挪过的项调一次 `rebindItems()`。

## 示例

```js
/** @type {Map<string, { name: string, unread: number }>} */
const chats = new Map([
  ['c1', { name: '家人群', unread: 0 }],
  ['c2', { name: '同事', unread: 2 }],
]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...chats.keys()];
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 56 };
  e.view = cell;
});
list.addEventListener('bindview', (e) => {
  const chat = chats.get(String(e.id));
  if (!(e.view instanceof TextView) || chat === undefined) return;
  e.view.text = chat.name + (chat.unread > 0 ? '（' + chat.unread + '）' : '');
});

/** @param {string} id */
function receive(id) {
  const chat = chats.get(id);
  if (chat === undefined) return;
  chat.unread += 1;
  list.rebindItems([id]);
}
setTimeout(() => receive('c1'), 5000);
```

**效果**：放进页面 5 秒后，「家人群」那一行变成「家人群（1）」，格子还是原来那个，其余的行不动。

```js
const list = new RecyclerView();
list.items = ['a', 'b'];
try {
  list.rebindItems(['z']);
} catch (err) {
  console.log(err.name, err.message);
}
```

**结果**：控制台输出 `NotFoundError Failed to execute 'rebindItems' on 'RecyclerView': there is no item with id "z"`。

## 对应的 Android API

`RecyclerView.Adapter.notifyItemChanged(int position, Object payload)`。JS 里按 id 说是哪几项，不用换算成下标；运行时带着一个记号交给系统，系统在原来的格子上重新填，不做换内容的淡入淡出动画。

## 参见

- [`bindview`](bindview-event.md)
- [`items`](items.md)：增删、挪动项
