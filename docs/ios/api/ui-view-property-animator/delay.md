---
type: reference
native: UIViewPropertyAnimator.delay
---

# `UIViewPropertyAnimator`：`delay` 属性

**`delay`** 属性是动画开始之前等的时间。

## 值

数，单位是秒。

- 只读。给它赋值抛 `TypeError`。
- 默认值是 0（实测）。
- 调 [`startAnimationAfterDelay()`](startanimationafterdelay.md) 时变成那次给的延迟（实测）。[`runningPropertyAnimatorWithDuration()`](runningpropertyanimatorwithduration.md) 的 `delay` 也在这里。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.2, {
  animations() { box.alpha = 0.5; },
});
animator.startAnimationAfterDelay(0.2);
console.log(animator.delay);
```

**结果**：输出 `0.2`。

## 对应的 iOS API

`UIViewPropertyAnimator.delay`。

## 参见

- [`startAnimationAfterDelay()`](startanimationafterdelay.md)
