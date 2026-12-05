---
type: reference
native: "android.view.WindowInsets#getInsets"
---

# `WindowInsets`：`systemGestures` 属性

**`systemGestures`** 只读属性是系统拿来认自己手势的区域占了窗口四条边的多少。用手势导航时，从左右边缘往里滑是返回，从底边往上滑是回桌面；手指从这些区域开始滑，系统可能把它当成自己的手势。

## 值

一个 [`Insets`](../insets.md)，四条边的单位是 [dp](../units.md)，可以是小数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 在 Pixel 6（Android 17，手势导航）上分屏、在下半的窗口时，量到的是左 29.7、上 0、右 29.7、下 32。
- `WindowInsets` 是快照，这个值拿到之后不会变。边衬变了时页面派发 [`windowinsetschange`](../activity/windowinsetschange-event.md)。

界面里有要从边缘开始拖动的东西（比如横着拖的滑块）时，把它摆在这个区域以内，用户的手指就不会从系统手势的区域开始滑。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const g = insets.systemGestures;
    console.log('手势区域', g.left, g.top, g.right, g.bottom);
  });
});
```

**结果**：输出系统手势区域四条边各占多少 dp。

## 对应的 Android API

`WindowInsets.getInsets(WindowInsets.Type.systemGestures())`。Java 返回整数像素，这里是 dp。

## 参见

- [`navigationBars`](navigationbars.md)：导航条
- [`BackEvent`](../back-event.md)：返回手势
