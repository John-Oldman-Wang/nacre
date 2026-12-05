---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#scrollToPositionWithOffset"
---

# `RecyclerView`：`scrollToPosition()` 方法

**`scrollToPosition()`** 方法让列表跳到某一项，不带动画。

## 语法

```
scrollToPosition(position)
scrollToPosition(position, { offset })
```

### 参数

**`position`**

要跳到的那一项在 [`items`](items.md) 里的下标，整数。小数向零取整。

**`options.offset`**

可选。数，单位是 [dp](../units.md)。

- 不给：滚最少的距离，让这一项整个露出来。这一项在看得见的范围下面，就停在列表的末尾；在上面，就停在列表的开头；已经整个看得见，不动。
- 给了：把这一项排在列表的开头，再往里挪 `offset` dp。开头从列表的内边距里面算起。`0` 就是让它贴着开头。

整个 options 是 `null` 或 `undefined` 时等于空对象。

### 返回值

无（`undefined`）。

### 异常

先查参数，再查列表在不在页面上。

**`TypeError`**

- 没传参数：`Failed to execute 'scrollToPosition': 1 argument required, but only 0 present.`
- `position` 不是有限的数：比如 `scrollToPosition: expected a finite number, got "x"`。
- options 不是对象：`scrollToPosition: the options are not an object`。
- `offset` 不是有限的数：比如 `scrollToPosition: offset: expected a finite number, got "x"`。

**`RangeError`**

`position` 不在 `items` 的范围里：比如 `Failed to execute 'scrollToPosition' on 'RecyclerView': position 3 is out of range [0, 2]`。

**`DOMException`**

`InvalidStateError`：列表自由时，`Failed to execute 'scrollToPosition': the view is not attached to an activity`。

## 说明

- 不是当场滚：列表下一次排版时才跳过去。调完马上读排列方式的 `firstVisibleItemPosition`，读到的还是原来的。要在跳过去之后做事，监听 [`scroll`](scroll-event.md)。
- 在 Pixel 6（Android 17）上，100 项、每项 64 dp 的列表，从最上面 `scrollToPosition(50)`，第 50 项停在末尾；再 `scrollToPosition(48)`，它已经整个看得见，不动；`scrollToPosition(10)`，第 10 项停在开头。`scrollToPosition(60, { offset: 128 })`，第 60 项离开头 128 dp，第 58 项在最上面。

## 示例

```js
const list = new RecyclerView();
const lm = new LinearLayoutManager();
list.layoutManager = lm;
list.items = Array.from({ length: 100 }, (_, i) => 'row' + i);

const toTop = new TextView();
toTop.text = '回到顶部';
toTop.addEventListener('click', () => {
  list.scrollToPosition(0, { offset: 0 });
});
```

**效果**：列表和 `toTop` 放进页面后，点「回到顶部」，列表立刻跳回第一项，第一项贴着开头。

```js
const list = new RecyclerView();
list.items = ['a', 'b', 'c'];
try {
  list.scrollToPosition(5);
} catch (err) {
  console.log(String(err));
}
```

**结果**：控制台输出 `RangeError: Failed to execute 'scrollToPosition' on 'RecyclerView': position 5 is out of range [0, 2]`。范围先于列表在不在页面上检查，所以自由的列表也抛 `RangeError`。

## 对应的 Android API

不给 `offset` 是 `RecyclerView.scrollToPosition(int)`，给了是 `LinearLayoutManager.scrollToPositionWithOffset(int, int)`（瀑布流是 `StaggeredGridLayoutManager` 上的同名方法）。Java 的 `offset` 是像素，这里是 dp。

## 参见

- [`smoothScrollToPosition()`](smoothscrolltoposition.md)：带动画地滚过去
- [`scrollBy()`](scrollby.md)：滚一段距离
- [`RecyclerView`](../recycler-view.md#没有绝对的滚动位置)
