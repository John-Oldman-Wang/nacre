---
type: reference
native: UIViewPropertyAnimator.running
---

# `UIViewPropertyAnimator`：`runningchange` 事件

**`runningchange`** 事件在 [`isRunning`](isrunning.md) 变了的时候派发。

## 语法

```
animator.addEventListener('runningchange', (event) => { })
```

## 事件对象

[`Event`](../event.md)，不带别的字段。要知道变成了什么，读 `animator.isRunning`。

不能取消。

## 什么时候派发

- `isRunning` 从 `false` 变成 `true`，或者反过来。实测一次 [`pausesOnCompletion`](pausesoncompletion.md) 为 `true` 的播放收到两次：开始时一次，这时 `isRunning` 是 `true`；播到头时一次，这时是 `false`，`state` 还是 `'active'`。
- 最常用的场合是 `pausesOnCompletion` 为 `true` 时：动画播到头不派发 [`finish`](finish-event.md)，只有这个事件告诉代码它停在终点了：`isRunning` 是 `false`，[`state`](state.md) 是 `'active'`，[`fractionComplete`](fractioncomplete.md) 是 1（实测）。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.2, {
  animations() { box.alpha = 0.5; },
});
animator.pausesOnCompletion = true;
animator.addEventListener('runningchange', () => {
  console.log(animator.isRunning, animator.state);
});
animator.startAnimation();
```

**结果**：先输出 `true active`，约 0.2 秒后输出 `false active`。

## 对应的 iOS API

用 KVO 观察 `UIViewAnimating` 的 `running`。

## 参见

- [`isRunning`](isrunning.md)
- [`pausesOnCompletion`](pausesoncompletion.md)
