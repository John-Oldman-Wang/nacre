---
type: reference
native: "-[UIViewPropertyAnimator finishAnimationAtPosition:]"
---

# `UIViewPropertyAnimator`：`finishAnimationAtPosition()` 方法

**`finishAnimationAtPosition()`** 方法结束一个停下的动画，并决定视图停在哪里。

## 语法

```
finishAnimationAtPosition(finalPosition)
```

### 参数

**`finalPosition`**

字符串，下面三个之一：

| 取值 | 效果 |
| --- | --- |
| `'end'` | 视图跳到终点，也就是 `animations` 里写的值（实测） |
| `'start'` | 视图跳回起点，也就是动画开始前的值 |
| `'current'` | 视图停在屏幕上此刻的样子（实测：`'linear'` 曲线拖到 0.5，等 0.1 秒再停，`alpha` 停在 0.5） |

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

`finalPosition` 不是三个名字之一：`finalPosition has no value "middle"; expected one of: …`，后面列出全部取值（实测）。

**`DOMException`**

- 动画不在 `'stopped'`：`name` 是 `'InvalidStateError'`（实测），信息是 `finishAnimationAtPosition needs a stopped animator (call stopAnimation(false) first); the animator is active`，末尾是动画此刻的 [`state`](state.md)。
- 系统拒绝这次调用：`name` 是 `'InvalidStateError'`，信息是 `finishAnimationAtPosition: the system refused (…)`。

## 说明

- 调用之后 [`state`](state.md) 马上是 `'inactive'`（实测）。
- `'current'` 取的是屏幕上画出来的样子。设了 [`fractionComplete`](fractioncomplete.md) 之后，在同一段代码里接着停下、调 `finishAnimationAtPosition('current')`，屏幕还没画过拖到的位置，视图回到起点的样子（实测：`alpha` 读出 1）。跟着手指拖动时，设进度和停下发生在不同的手势事件里，不会碰到这种情况。
- [`finish`](finish-event.md) 不在这次调用里派发，在下一轮派发：调用返回时还没收到（实测）。事件的 `position` 是这里给的位置（实测）。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(1, {
  curve: 'linear',
  animations() { box.alpha = 0; },
});
animator.addEventListener('finish', (e) => {
  console.log(e.position, box.alpha);
});
animator.pauseAnimation();
animator.fractionComplete = 0.5;
setTimeout(() => {
  animator.stopAnimation(false);
  animator.finishAnimationAtPosition('current');
}, 100);
```

**结果**：0.1 秒后方块停在半透明的样子，之后输出 `current` 和 0.5。

## 对应的 iOS API

`-[UIViewAnimating finishAnimationAtPosition:]`。`UIViewAnimatingPositionEnd` 写成 `'end'`，`UIViewAnimatingPositionStart` 写成 `'start'`，`UIViewAnimatingPositionCurrent` 写成 `'current'`。ObjC 里在别的阶段调它会抛 ObjC 的异常，这里抛 `InvalidStateError`。

## 参见

- [`stopAnimation()`](stopanimation.md)
- [`UIViewAnimatingEvent`](../ui-view-animating-event.md)：`finish` 的事件对象
