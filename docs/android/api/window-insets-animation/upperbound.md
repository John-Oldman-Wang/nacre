---
type: reference
native: "android.view.WindowInsetsAnimation.Bounds#getUpperBound"
---

# `WindowInsetsAnimation`：`upperBound` 属性

**`upperBound`** 只读属性是这一次动画里，在动的那几类边衬最大到多少。键盘的动画里它的底边是键盘完全弹出时的高。

## 值

一个 [`Insets`](../insets.md)，单位是 [dp](../units.md)；或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- [`windowinsetsanimationprepare`](../activity/windowinsetsanimationprepare-event.md) 时是 `null`：那时系统还没给出上下界。
- [`windowinsetsanimationstart`](../activity/windowinsetsanimationstart-event.md) 时定下，之后不变。只监听了 [`windowinsetsanimationend`](../activity/windowinsetsanimationend-event.md) 时，`end` 带的动画也有上下界。
- 键盘弹出时，最后一帧的 `ime.bottom` 等于 `upperBound.bottom`，弹完之后读 `activity.windowInsets` 的 `ime.bottom` 也等于它。
- 弹出和收起的上下界一样，不是反过来的：在 Pixel 6（Android 17，Gboard）上 `upperBound.bottom` 两次都是 346.29 dp。
- 键盘弹着时把屏幕横过来，Gboard 铺满整个屏幕、不占边衬，那一次动画的 `upperBound.bottom` 是 0（手动试的）。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    const upper = ev.animation?.upperBound;
    if (upper == null) return;
    console.log('键盘的高', upper.bottom);
  });
});
```

**结果**：在 Pixel 6（Gboard）上点输入框弹出键盘，输出 `键盘的高` 和约 346.29。

## 对应的 Android API

`WindowInsetsAnimation.Bounds.getUpperBound()`。Java 在 `onStart(animation, bounds)` 的第二个参数里给，这里在动画对象上；Java 是整数像素，这里是 dp。

## 参见

- [`lowerBound`](lowerbound.md)
- [`interpolatedFraction`](interpolatedfraction.md)：按它在上下界之间取这一帧的值
