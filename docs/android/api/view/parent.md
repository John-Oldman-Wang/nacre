---
type: reference
native: "android.view.View#getParent"
---

# `View`：`parent` 属性

**`parent`** 只读属性是视图的父视图：它被加进了哪个视图。没有父视图时是 `null`。

## 值

一个 [`View`](../view.md)，或者 `null`。父视图是下面三种之一：

- 一个 [`ViewGroup`](../view-group.md)：视图是用 [`addView()`](../view-group/addview.md) 加进去的。
- 一个 [`ScrollView`](../scroll-view.md) 或 [`HorizontalScrollView`](../horizontal-scroll-view.md)：视图是它的 `contentView`。
- 一个 [`RecyclerView`](../recycler-view.md)：视图是列表正在用的格子。

说明：

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 新建的视图是 `null`。
- 页面的 [`contentView`](../activity/contentview.md) 是 `null`：它直接放在页面上，没有父视图。
- 视图的树记在 JS 里，自由的视图之间也有父子关系：自由时也读得到。
- 读到的是加进去的那个 JS 对象本身，可以用 `===` 比较。父视图是 JS 子类（`class Row extends LinearLayout`）的实例时，读到的还是那个子类实例。
- [`removeView()`](../view-group/removeview.md)、[`removeAllViews()`](../view-group/removeallviews.md) 之后，被拿掉的视图读到 `null`。

没有专门通知它变化的事件：树只在 JS 调 `addView()`、`removeView()` 这些方法时变。列表的格子例外，系统丢掉的格子 `parent` 变成 `null`，见 [`RecyclerView`](../recycler-view.md)。

## 示例

```js
const row = new LinearLayout();
const icon = new View();
row.addView(icon);
console.log(icon.parent === row);
row.removeView(icon);
console.log(icon.parent);
```

**结果**：控制台先输出 `true`，再输出 `null`。

## 对应的 Android API

`View.getParent()`。Java 返回 `ViewParent`，页面的内容视图的父对象是系统自己的容器；这里只会是 JS 里的视图或 `null`，页面的 `contentView` 读到 `null`。

## 参见

- [`ViewGroup`：`children`](../view-group/children.md)：反过来，从父视图读子视图
- [原生类](../native-classes.md#树记在-js-里)：树记在 JS 里
- [`activity`](activity.md)：视图在哪个页面上
