---
type: reference
native: "android.view.View#getContext"
---

# `View`：`activity` 属性

**`activity`** 只读属性是视图所在的[页面](../activity.md)：视图在哪个页面的树上，就是哪个页面。视图自由时是 `null`。

## 值

一个 [`Activity`](../activity.md)，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 新建的视图是 `null`。
- 视图写成页面的 [`contentView`](../activity/contentview.md)，或者加进一个已经在页面上的父视图之后，它和它的整棵子树都读到那个页面。
- 从页面的树上拿下来（[`removeView()`](../view-group/removeview.md)、换掉 `contentView`、加进一个自由的父视图）之后又是 `null`。
- 页面销毁之后，原来在它上面的视图都读到 `null`，可以放进新的页面。
- 自由的视图之间搭的树还是自由的：子视图加进一个自由的父视图，读到的还是 `null`。

没有专门通知它变化的事件。视图什么时候挂上、拿下来由 JS 自己的代码决定；页面销毁时 [`application`](../application.md) 上派发 `activitydestroy`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  const label = new TextView();
  root.addView(label);
  console.log(label.activity);
  e.activity.contentView = root;
  console.log(label.activity === e.activity);
});
```

**结果**：控制台先输出 `null`，再输出 `true`。

## 对应的 Android API

`View.getContext()`。Java 的视图建的时候就要传页面，之后不变；这里视图放进哪个页面的树才属于哪个页面，读到的是 `Activity` 或 `null`，不是 `Context`。

## 参见

- [原生类](../native-classes.md#视图建出来是自由的)：自由和挂上
- [`parent`](parent.md)：父视图
- [`Activity`：`contentView`](../activity/contentview.md)：把视图放进页面
