---
type: reference
native: "android.view.WindowInsets#getInsets"
---

# `WindowInsets`：`systemBars` 属性

**`systemBars`** 只读属性是系统栏占了窗口四条边的多少。系统栏是状态栏、导航条和标题栏合在一起。

## 值

一个 [`Insets`](../insets.md)，四条边的单位是 [dp](../units.md)，可以是小数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 每条边取状态栏、导航条、标题栏在这条边上占得最多的那个：顶边等于 [`statusBars`](statusbars.md) 和 [`navigationBars`](navigationbars.md) 的顶边里大的那个，底边同理。
- 不包括摄像头开孔。开孔占的边在 [`displayCutout`](displaycutout.md) 里。
- `WindowInsets` 是快照，这个值拿到之后不会变。边衬变了时页面派发 [`windowinsetschange`](../activity/windowinsetschange-event.md)，再读一次 [`activity.windowInsets`](../activity/windowinsets.md)。

在 Pixel 6（Android 17，显示大小是出厂设置，手势导航）上量到的值：

| 状态 | 左、上、右、下（dp） |
| --- | --- |
| 竖屏，全屏 | 0、约 48.76、0、24 |
| 横屏，全屏 | 0、约 28.19、0、24 |
| 分屏，在上半 | 0、约 48.76、0、0 |
| 分屏，在下半 | 0、0、0、24 |

- 横屏时状态栏变矮，手势导航条还在底边。
- 分屏时状态栏只压着上半个窗口，手势导航条只压着下半个，另一边是 0。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
  });
});
```

**效果**：`root` 的内容从状态栏下面开始，到导航条上面为止。转屏、分屏之后边衬变了，内边距跟着重设。

## 对应的 Android API

`WindowInsets.getInsets(WindowInsets.Type.systemBars())`。Java 返回整数像素，这里是 dp。

## 参见

- [`displayCutout`](displaycutout.md)：横屏时还要避开摄像头开孔
- [避开系统栏和刘海](../../guides/window-insets.md)
