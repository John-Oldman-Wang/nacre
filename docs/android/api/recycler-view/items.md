---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#setAdapter"
---

# `RecyclerView`：`items` 属性

**`items`** 属性是列表的内容：一份快照，按顺序列出每一项的 id。写进一份新的快照，系统按 id 比出增删和挪动，带动画地更新屏幕。

## 值

数组。每个元素是下面两种之一：

| 写法 | 含义 |
| --- | --- |
| 一个 id：字符串或整数 | 一项，种类是 `'default'` |
| `{ id, viewType }` | 一项，种类是 `viewType`。`viewType` 按 `String()` 转成字符串，不写是 `'default'` |

- 可读：是。读回的是一个冻结的数组。写的是 id 的元素原样读回；写的是对象的元素读回一个冻结的 `{ id, viewType }`，是新的对象，不是写进去的那个。只写了 `{ id }` 的，读回的 `viewType` 是 `'default'`。
- 可写：是。视图自由时也能写。写进去之后再改原来的数组，属性不变。
- 默认值：`[]`。
- 没有再写时，每次读到的是同一个数组。
- 收任何能迭代的对象，比如 `Set`。
- id 是字符串或整数，可以是负数和 0。`'1'` 和 `1` 是两个不同的 id。同一份 `items` 里 id 不能重复。
- 写进去就能马上读到新的值。列表放在页面上时，系统拿新的和旧的按 id 比：
  - 新的里多出来的 id 是新加的项，系统为它派发 [`bindview`](bindview-event.md)。
  - 新的里没有的 id 是删掉的项。
  - 两边都有、位置变了的是挪动的项。它原来的格子挪到新位置上，**不**重新派发 `bindview`。
  - 两边都有、`viewType` 变了的，系统换一个这种的格子重新显示它。
  - 两边都有、`viewType` 没变的，系统认为内容没变。内容变了要调 [`rebindItems()`](rebinditems.md)。
- 增删、挪动带的动画由 [`itemAnimator`](itemanimator.md) 决定。
- 在 [`bindview`](bindview-event.md) 的监听器里也能写。这时系统正在排版，它等这一次排完再按新的内容更新，读 `items` 马上读到的就是新的。
- 用户拖动排序、划走一项时，运行时也会写 `items`，见[拖动排序和滑动删除](../../guides/list-drag-and-swipe.md)。

### 写错时

抛 `TypeError`，`items` 保持原来的值：

- 不是能迭代的对象（字符串、数、`null`）：比如 `items: expected an array, got "abc"`。
- 某一项不是 id、也不是带 id 的对象（`null`、小数、`NaN`、`Infinity`、布尔、没有 `id` 的对象、`id` 是 `null` 或小数）：比如 `items: ids must be strings or integers, got 1.5`。
- id 重复：比如 `items: item id "x" appears more than once`。

## 示例

```js
const list = new RecyclerView();
list.items = ['a', 7, { id: 'b', viewType: 'header' }, { id: 'c' }];
const got = list.items;
console.log(got[0], got[1], JSON.stringify(got[2]), JSON.stringify(got[3]));
```

**结果**：控制台输出 `a 7 {"id":"b","viewType":"header"} {"id":"c","viewType":"default"}`。

```js
const list = new RecyclerView();
list.items = ['a', 'b', 'c'];
list.items = list.items.filter((x) => x !== 'b');
list.items = ['c', 'a'];
```

**效果**：放进页面后，先是 `a`、`b`、`c` 三项；`b` 删掉，`c` 往上挪一格；最后 `c` 挪到 `a` 前面。每一步都带动画，`a`、`c` 的格子不重新填。

```js
const list = new RecyclerView();
try {
  list.items = ['x', 'y', 'x'];
} catch (err) {
  console.log(String(err), list.items.length);
}
```

**结果**：控制台输出 `TypeError: items: item id "x" appears more than once 0`。写错之后 `items` 还是原来的空数组。

## 对应的 Android API

`RecyclerView.setAdapter()` 加上 Adapter 的 `getItemCount()`、`getItemViewType()`，以及数据变了之后的 `notifyItemInserted()`、`notifyItemRemoved()`、`notifyItemMoved()` 或者 `DiffUtil`。JS 里不用写 Adapter：列表只要 id，比对由运行时按 id 做，不用自己算出增删再逐个通知。`viewType` 是字符串，不是整数。

## 参见

- [`createview`](createview-event.md)、[`bindview`](bindview-event.md)：建格子、填格子
- [`rebindItems()`](rebinditems.md)：id 没变、内容变了
- [`itemAnimator`](itemanimator.md)：增删、挪动的动画
- [做一个列表](../../guides/lists.md)
