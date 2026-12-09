---
type: reference
native: UIViewPropertyAnimator.running
---

# `UIViewPropertyAnimator`：`isRunning` 属性

**`isRunning`** 属性说明动画此刻是不是在走。

## 值

布尔。

| 取值 | 含义 |
| --- | --- |
| `true` | 在走：视图正在变 |
| `false` | 没在走：暂停着、停下了，或者没在做动画 |

- 只读。给它赋值抛 `TypeError`（实测）。
- 默认值是 `false`（实测）。
- [`startAnimation()`](startanimation.md) 之后是 `true`，[`pauseAnimation()`](pauseanimation.md) 之后是 `false`，这时 [`state`](state.md) 还是 `'active'`（实测）。
- 它变了派发 [`runningchange`](runningchange-event.md)。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(1, {
  animations() { box.alpha = 0; },
});
animator.startAnimation();
console.log(animator.isRunning);
animator.pauseAnimation();
console.log(animator.isRunning, animator.state);
```

**结果**：依次输出 `true`、`false active`。

## 对应的 iOS API

`UIViewAnimating.running`（ObjC 的 getter 是 `isRunning`）。

## 参见

- [`runningchange`](runningchange-event.md)
- [`state`](state.md)
