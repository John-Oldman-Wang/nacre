---
type: reference
native: UIViewPropertyAnimator.fractionComplete
---

# `UIViewPropertyAnimator`：`fractionComplete` 属性

**`fractionComplete`** 属性是动画的进度：0 是起点，1 是终点。动画暂停时写它，视图跳到这个进度。

## 值

数，0 到 1 的比例。

- 可读，可写。
- 默认值是 0（实测）。
- 动画走着时它每一帧都在变，没有事件通知。要逐帧读它，用 [`CADisplayLink`](../ca-display-link.md)。
- 暂停时写进去的值读得回来（实测）。[`scrubsLinearly`](scrubslinearly.md) 决定视图在这个进度上的样子按直线算还是按速度曲线算。
- 动画还没开始（[`state`](state.md) 是 `'inactive'`）时写它，动画进入 `'active'` 并暂停在这个进度上，`animations` 在这次赋值里执行。这一条来自 iOS 的定义，**未在模拟器验证**；验收用例里先调 [`pauseAnimation()`](pauseanimation.md) 再写。
- 动画走着时写它的效果**未在模拟器验证**。要拖动进度，先暂停。

### 写错时

- 转不出有限的数：抛 `TypeError`：`fractionComplete must be a finite number, got "abc"`。
- 系统拒绝这次写入（比如 [`isInterruptible`](isinterruptible.md) 是 `false`）：抛 [`DOMException`](../dom-exception.md)，`name` 是 `'InvalidStateError'`，信息是 `fractionComplete: the system refused (…)`，括号里是系统给的原因。**未在模拟器验证。**

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(1, {
  curve: 'linear',
  animations() { box.alpha = 0; },
});
animator.pauseAnimation();
animator.fractionComplete = 0.5;
console.log(animator.fractionComplete);
```

**效果**：控制台输出 `0.5`，方块停在半透明的样子。

跟着手指拖动进度的完整写法见指南[做一个能打断的动画](../../guides/interruptible-animations.md)。

## 对应的 iOS API

`UIViewAnimating.fractionComplete`。

## 参见

- [`pauseAnimation()`](pauseanimation.md)
- [`scrubsLinearly`](scrubslinearly.md)
- [`continueAnimationWithTimingParameters()`](continueanimationwithtimingparameters.md)：拖完之后接着播
