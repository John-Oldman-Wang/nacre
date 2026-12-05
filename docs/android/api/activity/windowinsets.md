---
type: reference
native: "android.view.View#getRootWindowInsets"
---

# `Activity`：`windowInsets` 属性

**`windowInsets`** 只读属性是页面的窗口现在的**窗口边衬**：状态栏、导航条、摄像头开孔、软键盘这些系统的东西，各占了窗口四条边的多少。

页面的内容默认铺满整个窗口，包括状态栏和导航条底下。要让内容不被挡住，按这里的值给视图加内边距。

## 值

一个 [`WindowInsets`](../window-insets.md)，或者 `null`。七类边衬各是一个 [`Insets`](../insets.md)，单位是 [dp](../units.md)，可以是小数。

- 可读：是。每次读是一份新的快照：两次读到的不是同一个对象，值一样。拿到之后系统的边衬变了，手里这一份不会跟着变。
- 可写：否。给它赋值抛 `TypeError`。
- 在 `application` 的 `activitycreate` 事件里是 `null`：那时页面刚建好，窗口还没挂到屏幕上，系统还没分发过边衬。窗口挂上之后页面派发一次 [`windowinsetschange`](windowinsetschange-event.md)，从那时起有值。
- 变了时页面派发 [`windowinsetschange`](windowinsetschange-event.md)，再读一次就是新的值。
- 键盘弹出、收起的动画里，从 `windowinsetschange` 起读到的已经是动画终点的值。每一帧的值在 [`windowinsetsanimationprogress`](windowinsetsanimationprogress-event.md) 的事件里。
- 页面销毁之后是 `null`。

在 Pixel 6（Android 17，显示大小是出厂设置）上竖屏、键盘收起时：

- `systemBars` 的左、上、右、下依次是 0、约 48.76、0、24 dp（顶上是状态栏，底下是手势导航条）。
- `displayCutout` 的 `top` 约 48.76 dp，和状态栏一样高。
- `ime` 的 `bottom` 是 0。键盘弹出之后是 346.29 dp。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  console.log('建好时', activity.windowInsets);
  const root = new LinearLayout();
  activity.contentView = root;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
    console.log('边衬', insets.systemBars.top, insets.systemBars.bottom);
  });
});
```

**结果**：先输出 `建好时 null`；窗口挂上屏幕之后输出一行边衬，在 Pixel 6 上竖屏是约 48.76 和 24。根视图的内容从状态栏下面开始，到手势导航条上面为止。

## 对应的 Android API

`View.getRootWindowInsets()`，在页面最外层的视图上问。Java 返回的 `WindowInsets` 要按 `WindowInsets.Type` 一类一类取（`getInsets(WindowInsets.Type.systemBars())`），这里七类已经取好，是 `WindowInsets` 上的属性；Java 是整数像素，这里换成了 dp。Java 在窗口挂上之前返回 `null`，这里一样。

## 参见

- [`windowinsetschange`](windowinsetschange-event.md)：边衬变了
- [`WindowInsets`](../window-insets.md)：七类边衬各是什么
- [`softInputAdjust`](softinputadjust.md)：键盘弹出时系统推不推窗口
- [避开系统栏和刘海](../../guides/window-insets.md)
