---
type: reference
native: "android.graphics.Insets#bottom"
---

# `Insets`：`bottom` 属性

**`bottom`** 只读属性是下边往里占了多少，单位是 [dp](../units.md)。

## 值

数，可以是小数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 窗口边衬里的值都是不小于 0 的有限数。
- `Insets` 是快照，这个值拿到之后不会变。
- 在 Pixel 6（Android 17，手势导航）上竖屏时，[`systemBars`](../window-insets/systembars.md) 的下边是 24（63 像素），是手势导航条的高。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  activity.contentView = root;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingBottom = insets.systemBars.bottom;
  });
});
```

**效果**：`root` 的内容到导航条上面为止。

## 对应的 Android API

`android.graphics.Insets` 的 `bottom` 字段。Java 是整数像素，这里是 dp。

## 参见

- [`Insets`](../insets.md)
- [`WindowInsets`](../window-insets.md)
