---
type: reference
native: "android.view.WindowInsetsAnimation.Bounds#getLowerBound"
---

# `WindowInsetsAnimation`：`lowerBound` 属性

**`lowerBound`** 只读属性是这一次动画里，在动的那几类边衬最小到多少。键盘的动画里它的底边是 0：键盘完全收起时。

## 值

一个 [`Insets`](../insets.md)，单位是 [dp](../units.md)；或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- [`windowinsetsanimationprepare`](../activity/windowinsetsanimationprepare-event.md) 时是 `null`：那时系统还没给出上下界。
- [`windowinsetsanimationstart`](../activity/windowinsetsanimationstart-event.md) 时定下，之后不变。只监听了 [`windowinsetsanimationend`](../activity/windowinsetsanimationend-event.md) 时，`end` 带的动画也有上下界。
- 弹出和收起的上下界一样，不是反过来的：在 Pixel 6（Android 17，Gboard）上两次都是底边 0 到 346.29 dp。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationprepare', (ev) => {
    console.log('prepare', ev.animation?.lowerBound);
  });
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    console.log('start', ev.animation?.lowerBound?.bottom);
  });
});
```

**结果**：点输入框弹出键盘，先输出 `prepare null`，再输出 `start 0`。

## 对应的 Android API

`WindowInsetsAnimation.Bounds.getLowerBound()`。Java 在 `onStart(animation, bounds)` 的第二个参数里给，这里在动画对象上；Java 是整数像素，这里是 dp。

## 参见

- [`upperBound`](upperbound.md)
- [`interpolatedFraction`](interpolatedfraction.md)：按它在上下界之间取这一帧的值
