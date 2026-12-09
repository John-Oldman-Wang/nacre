---
type: reference
native: UIViewPropertyAnimator.duration
---

# `UIViewPropertyAnimator`：`duration` 属性

**`duration`** 属性是动画的时长。

## 值

数，单位是秒。

- 只读。给它赋值抛 `TypeError`（实测）。
- 值是创建时给的时长（实测），之后不变。

## 示例

```js
const animator = new UIViewPropertyAnimator(0.4);
console.log(animator.duration);
```

**结果**：输出 `0.4`。

## 对应的 iOS API

`UIViewPropertyAnimator.duration`。

## 参见

- [`UIViewPropertyAnimator()`](constructor.md)：创建时给出时长
- [`continueAnimationWithTimingParameters()`](continueanimationwithtimingparameters.md)：`durationFactor` 是它的倍数
