---
type: reference
native: "-[UIView layoutSubviews]"
---

# `UIView`：`layoutsubviews` 事件

**`layoutsubviews`** 事件在视图完成一次子视图布局之后派发，但只在尺寸（`bounds.size`）或安全区边距（`safeAreaInsets`）首次测量或相对上次派发发生变化时触发。

这可以用来让子图层（`CALayer`）尺寸跟随视图自动更新，或者根据最新宽度重算高度。

## 语法

```
view.addEventListener('layoutsubviews', (event) => { })
```

## 事件对象

[`Event`](../event.md)。没有额外字段；最新尺寸和边距直接从 `view.bounds` 和 `view.safeAreaInsets` 读。

不能取消。

## 什么时候派发

- 在 UIKit 调完 `layoutSubviews` 之后**当场同步**派发。比如在 [`UIView.animateWithDuration()`](animatewithduration.md) 块里改约束后调 `layoutIfNeeded()`，监听器就在这期间立刻执行，因此可以直接给子图层或动画层设置同步动画。
- 做过按 `(bounds.size, safeAreaInsets)` 去重：尺寸和安全区和上次派发时一样时，重复调用 `setNeedsLayout()` + `layoutIfNeeded()` 不会再次触发。
- 在这个视图上取消最后一个 `layoutsubviews` 监听后，再去重记录会重置；重新加上监听时，下一次布局会按新快照再派发一次。
- 不加监听器时零额外回调。

## 示例

```js
const card = new UIView();
card.frame = new CGRect(0, 0, 120, 40);
const bg = new CALayer();
card.layer.addSublayer(bg);

card.addEventListener('layoutsubviews', () => {
  bg.frame = card.bounds;
});

card.layoutIfNeeded();
console.log(bg.frame.width, bg.frame.height);
```

**结果**：控制台输出 `120 40`。之后再改变 `card` 的大小并触发布局，`bg.frame` 会跟着同步更新。

## 对应的 iOS API

覆写 `-[UIView layoutSubviews]`。这里写成事件，只在监听且 `(bounds.size, safeAreaInsets)` 变化时当场派发。

## 参见

- [`layoutIfNeeded()`](layoutifneeded.md)
- [`bounds`](bounds.md)、[`safeAreaInsets`](safeareainsets.md)
- [`UIViewController`：`layout`](../ui-view-controller/layout-event.md)
