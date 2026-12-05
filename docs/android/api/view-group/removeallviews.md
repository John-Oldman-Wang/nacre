---
type: reference
native: "android.view.ViewGroup#removeAllViews"
---

# `ViewGroup`：`removeAllViews()` 方法

**`removeAllViews()`** 方法把容器的子视图全部拿掉。

## 语法

```
removeAllViews()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

无。容器本来就是空的也不抛。

## 说明

和对每个子视图调一次 [`removeView()`](removeview.md) 一样：

- 每个子视图的 [`parent`](../view/parent.md) 都是 `null`，容器的 [`children`](children.md) 是空数组。
- 容器在页面上时，拿掉的子视图连同它们的子树都从页面上拿下来，变回自由的。状态和监听器留着，可以再放进页面。
- 只拿掉直接的子视图：子视图自己的子视图不动，还在它们下面。

## 示例

```js
const list = new LinearLayout();
list.orientation = 'vertical';
const group = new LinearLayout();
const item = new TextView();
group.addView(item);
list.addView(group);
list.addView(new TextView());
list.removeAllViews();
console.log(list.children.length, group.parent, item.parent === group);
```

**结果**：控制台输出 `0 null true`：`group` 被拿掉了，它下面的 `item` 还在它下面。

```js
/** @param {LinearLayout} list @param {string[]} names */
function render(list, names) {
  list.removeAllViews();
  for (const name of names) {
    const row = new TextView();
    row.text = name;
    list.addView(row);
  }
}
```

**效果**：每次调 `render()` 都把列表清空，再按 `names` 重新建一遍。行数多、要滚动时用 [`RecyclerView`](../recycler-view.md)，它只建看得见的那几行，滚动时复用。

## 对应的 Android API

`ViewGroup.removeAllViews()`。

## 参见

- [`removeView()`](removeview.md)：拿掉一个子视图
- [`children`](children.md)：全部子视图
