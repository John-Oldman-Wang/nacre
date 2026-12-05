---
type: reference
native: "android.view.WindowInsets#getInsets"
---

# `WindowInsets`：`statusBars` 属性

**`statusBars`** 只读属性是状态栏占了窗口四条边的多少。状态栏是屏幕顶上显示时间、电量、通知图标的那一条。

## 值

一个 [`Insets`](../insets.md)，四条边的单位是 [dp](../units.md)，可以是小数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 状态栏在窗口顶上时，只有 `top` 大于 0。
- 在 Pixel 6（Android 17，显示大小是出厂设置）上竖屏时 `top` 约是 48.76 dp（128 像素）。
- 分屏时，在下半的窗口上不压着状态栏，`top` 是 0。
- `WindowInsets` 是快照，这个值拿到之后不会变。边衬变了时页面派发 [`windowinsetschange`](../activity/windowinsetschange-event.md)。

只是要让内容不被挡住时，用 [`systemBars`](systembars.md)：它把状态栏和导航条一起算进去了。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    console.log('状态栏高', insets.statusBars.top);
  });
});
```

**结果**：在 Pixel 6 上竖屏启动时，输出 `状态栏高` 和约 48.76。

## 对应的 Android API

`WindowInsets.getInsets(WindowInsets.Type.statusBars())`。Java 返回整数像素，这里是 dp。

## 参见

- [`systemBars`](systembars.md)：状态栏和导航条合在一起
- [避开系统栏和刘海](../../guides/window-insets.md)
