---
type: reference
native: UIViewPropertyAnimator.state
---

# `UIViewPropertyAnimator`：`state` 属性

**`state`** 属性说明动画处在哪个阶段。

## 值

字符串，下面三个之一：

| 取值 | 含义 |
| --- | --- |
| `'inactive'` | 没在做动画。刚建好、动画结束之后、`stopAnimation(true)` 之后是这个 |
| `'active'` | 在做动画：走着，或者暂停着。[`startAnimation()`](startanimation.md)、[`pauseAnimation()`](pauseanimation.md)、写 [`fractionComplete`](fractioncomplete.md) 之后是这个 |
| `'stopped'` | 停下了，等着 [`finishAnimationAtPosition()`](finishanimationatposition.md) 决定视图停在哪。`stopAnimation(false)` 之后是这个 |

- 只读。给它赋值抛 `TypeError`（实测）。
- 默认值是 `'inactive'`（实测）。
- 它跟着上面这些调用当场变（实测）。动画自己播完时变回 `'inactive'`，同时派发 [`finish`](finish-event.md)。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.3, {
  animations() { box.alpha = 0; },
});
console.log(animator.state);
animator.startAnimation();
console.log(animator.state);
animator.stopAnimation(false);
console.log(animator.state);
```

**结果**：依次输出 `inactive`、`active`、`stopped`。

## 对应的 iOS API

`UIViewAnimating.state`。`UIViewAnimatingStateInactive` 写成 `'inactive'`，`UIViewAnimatingStateActive` 写成 `'active'`，`UIViewAnimatingStateStopped` 写成 `'stopped'`。

## 参见

- [三个阶段](../ui-view-property-animator.md#三个阶段)
- [`isRunning`](isrunning.md)：`'active'` 里区分走着和暂停着
