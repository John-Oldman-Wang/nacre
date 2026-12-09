---
type: reference
native: UIViewPropertyAnimator.pausesOnCompletion
---

# `UIViewPropertyAnimator`：`pausesOnCompletion` 属性

**`pausesOnCompletion`** 属性决定动画播到头时是结束，还是停在那里等着。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 播到头时不结束：[`state`](state.md) 还是 `'active'`，[`isRunning`](isrunning.md) 变成 `false`，[`fractionComplete`](fractioncomplete.md) 是 1，不派发 [`finish`](finish-event.md)，派发 [`runningchange`](runningchange-event.md)（实测）。之后可以反向播回去、再拖动 |
| `false` | 播到头时结束：`state` 变成 `'inactive'`，派发 `finish` |

- 可读，可写。
- 默认值是 `false`（实测）。
- 写入时按 `Boolean()` 转换。
- 它只由代码改，变的时候没有事件。
- 为 `true` 时，要结束动画就调 [`stopAnimation(false)`](stopanimation.md) 再调 [`finishAnimationAtPosition()`](finishanimationatposition.md)，这时派发 `finish`（实测）。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.2, {
  animations() { box.alpha = 0.5; },
});
animator.pausesOnCompletion = true;
animator.addEventListener('runningchange', () => {
  if (!animator.isRunning && animator.fractionComplete === 1) {
    console.log('停在终点', animator.state);
  }
});
animator.startAnimation();
```

**结果**：0.2 秒后输出 `停在终点 active`。

## 对应的 iOS API

`UIViewPropertyAnimator.pausesOnCompletion`。ObjC 里这时完成回调不调，要用 KVO 观察 `running`；这里监听 `runningchange`。

## 参见

- [`runningchange`](runningchange-event.md)
