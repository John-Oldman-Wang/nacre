---
type: reference
native: "android.app.Activity#setContentView"
---

# `Activity`：`contentView` 属性

**`contentView`** 属性是页面的内容：一个视图。写进去的视图和它的整棵子树显示在这个页面的窗口里。

## 值

一个视图（[`View`](../view.md) 或它的子类），或者 `null`。

- **可读**：读到的是写进去的那个视图。页面刚建好时是 `null`。
- **可写**：写一个视图，它和它的整棵子树挂上这个页面，原来的内容被拿下来、变回自由的。写 `null` 或 `undefined` 把内容拿下来，页面变空。
- 写的视图原来在别的父视图下，或者是另一个页面的内容，会先从那里移出来。
- 写和现在相同的视图什么都不变。
- 作为内容的视图，[`parent`](../view/parent.md) 是 `null`，[`activity`](../view/activity.md) 是这个页面。
- 内容默认铺满整个窗口，包括状态栏和导航条底下。要不被挡住，按 [`windowInsets`](windowinsets.md) 给它加内边距，见[避开系统栏和刘海](../../guides/window-insets.md)。
- 在 [`activitycreate`](../application/activitycreate-event.md) 的回调里写的内容赶得上第一帧：页面第一次显示时就有它。
- 内容从这个页面的树里拿下来（换成别的、写 `null`、加进别的父视图）之后，`contentView` 跟着变：加进别的父视图时，页面的 `contentView` 变成 `null`。

视图挂上、拿下来分别是什么意思，见[原生类](../native-classes.md#视图建出来是自由的)。

### 写错时

- 写不是视图的值（字符串、普通对象）抛 `TypeError: Failed to set the 'contentView' property on 'Activity': the value is not of type 'View'.`，`contentView` 不变。

### 页面销毁之后

- 读出 `null`。原来的内容变回自由的视图，JS 里的树（`children`、`parent`）不变，可以放进别的页面。
- 写一个视图抛 `DOMException`，`name` 是 `InvalidStateError`：`Failed to set the 'contentView' property on 'Activity': the activity has been destroyed`。写不进去的视图原来在哪还在哪。
- 写 `null` 或 `undefined` 什么都不做。
- 写不是视图的值照样抛上面那个 `TypeError`。

## 示例

### 页面来了时放上内容

```js
application.addEventListener('activitycreate', (e) => {
  const screen = new LinearLayout();
  screen.orientation = 'vertical';
  screen.paddingTop = 80;

  const title = new TextView();
  title.text = '首页';
  title.textSize = 24;
  screen.addView(title);

  e.activity.contentView = screen;
});
```

**效果**：页面第一次显示时，屏幕上方就有「首页」两个字。

### 换内容

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const home = new TextView();
  home.text = '首页';
  home.paddingTop = 80;
  const detail = new TextView();
  detail.text = '详情';
  detail.paddingTop = 80;

  activity.contentView = home;
  home.addEventListener('click', () => {
    activity.contentView = detail;
    console.log(home.activity, detail.activity === activity);
  });
});
```

**效果**：点「首页」，页面换成「详情」，控制台输出 `null true`：换下来的视图变回自由的，换上去的挂上了这个页面。

## 对应的 Android API

`Activity.setContentView(view)`。这里是可读写的属性，读到的就是写进去的视图。写 `null` 把内容拿下来。

## 参见

- [`Activity`](../activity.md)
- [`activitycreate`](../application/activitycreate-event.md)：在这里放内容
- [原生类](../native-classes.md)：视图自由、挂上是什么意思
- [`windowInsets`](windowinsets.md)：内容被系统栏挡住的部分
