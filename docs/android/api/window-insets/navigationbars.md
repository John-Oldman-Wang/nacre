---
type: reference
native: "android.view.WindowInsets#getInsets"
---

# `WindowInsets`：`navigationBars` 属性

**`navigationBars`** 只读属性是导航条占了窗口四条边的多少。导航条是屏幕底边上系统用来返回、回桌面的那一条：用手势导航时是一条细横线，用三键导航时是三个按钮。

## 值

一个 [`Insets`](../insets.md)，四条边的单位是 [dp](../units.md)，可以是小数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 在 Pixel 6（Android 17，显示大小是出厂设置，手势导航）上，竖屏和横屏时导航条都在底边，占 24 dp（63 像素）。
- 分屏时，在上半的窗口上不压着导航条，底边是 0。
- `WindowInsets` 是快照，这个值拿到之后不会变。边衬变了时页面派发 [`windowinsetschange`](../activity/windowinsetschange-event.md)。

只是要让内容不被挡住时，用 [`systemBars`](systembars.md)：它把状态栏和导航条一起算进去了。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bar = insets.navigationBars;
    console.log('导航条', bar.left, bar.top, bar.right, bar.bottom);
  });
});
```

**结果**：在 Pixel 6（手势导航）上竖屏启动时，输出 `导航条 0 0 0 24`。

## 对应的 Android API

`WindowInsets.getInsets(WindowInsets.Type.navigationBars())`。Java 返回整数像素，这里是 dp。

## 参见

- [`systemBars`](systembars.md)：状态栏和导航条合在一起
- [`systemGestures`](systemgestures.md)：系统拿来认手势的区域
