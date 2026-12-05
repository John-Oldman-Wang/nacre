---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#scrollBy"
---

# `RecyclerView`：`scrollBy()` 方法

**`scrollBy()`** 方法让列表当场滚一段距离，不带动画。

## 语法

```
scrollBy(dx, dy)
```

### 参数

**`dx`**

横着滚多远，数，单位是 [dp](../units.md)。正数让内容往左走（看到右边的项），负数相反。竖着的列表上写 `0`。

**`dy`**

竖着滚多远，数，单位是 dp。正数让内容往上走（看到下面的项），负数相反。横着的列表上写 `0`。

两个参数都要传。

### 返回值

无（`undefined`）。

### 异常

先查参数，再查列表在不在页面上。

**`TypeError`**

- 少传了参数：`Failed to execute 'scrollBy': 2 arguments required, but only 1 present.`
- 某个参数不是有限的数：比如 `scrollBy: expected a finite number, got "x"`。

**`DOMException`**

`InvalidStateError`：列表自由时，`Failed to execute 'scrollBy': the view is not attached to an activity`。

## 说明

- 当场滚：调完马上读排列方式的 `firstVisibleItemPosition`，读到的就是新的。
- 滚到头就停，多出来的距离不算，不报错。`scrollBy(0, -100000)` 就是滚回最上面。
- 滚完派发 [`scroll`](scroll-event.md)，带着这一次实际滚了多远。这个事件晚一点才到，不在 `scrollBy()` 返回之前。
- 距离按页面的密度换成整数像素，四舍五入。

在 Pixel 6（Android 17）上，100 项、每项 64 dp 的列表，`scrollBy(0, 320)` 之后第 5 项到了最上面，[`verticalScrollOffset`](verticalscrolloffset.md) 是 `320`，`scroll` 事件带的是 `dx` 0、`dy` 320。

## 示例

```js
const list = new RecyclerView();
const lm = new LinearLayoutManager();
list.layoutManager = lm;
list.items = Array.from({ length: 100 }, (_, i) => 'row' + i);

const next = new TextView();
next.text = '往下翻一点';
next.addEventListener('click', () => {
  list.scrollBy(0, 200);
  console.log(lm.firstVisibleItemPosition);
});
```

**效果**：列表和 `next` 放进页面后，每点一次，列表往下滚 200 dp，控制台输出滚完之后最上面看得见的是第几项。

## 对应的 Android API

`RecyclerView.scrollBy(int x, int y)`。Java 是像素，这里是 dp。

## 参见

- [`smoothScrollBy()`](smoothscrollby.md)：带动画地滚
- [`scroll`](scroll-event.md)：滚了多远
- [`RecyclerView`](../recycler-view.md#没有绝对的滚动位置)
