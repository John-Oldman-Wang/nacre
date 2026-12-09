---
type: reference
native: "-[UIViewPropertyAnimator addCompletion:]"
---

# `UIViewPropertyAnimator`：`finish` 事件

**`finish`** 事件在动画结束、[`state`](state.md) 回到 `'inactive'` 时派发。

## 语法

```
animator.addEventListener('finish', (event) => { })
```

## 事件对象

[`UIViewAnimatingEvent`](../ui-view-animating-event.md)（实测），除 `type`、`target` 外带一个字段：

**[`position`](../ui-view-animating-event/position.md)**

视图停在哪里：

| 取值 | 什么时候 |
| --- | --- |
| `'end'` | 正着播完（实测），或者 `finishAnimationAtPosition('end')`（实测） |
| `'start'` | 倒着播回起点（实测），或者 `finishAnimationAtPosition('start')` |
| `'current'` | `finishAnimationAtPosition('current')`（实测） |

不能取消。

## 什么时候派发

- 动画自己播完时（实测）。
- [`finishAnimationAtPosition()`](finishanimationatposition.md) 之后（实测）。不在那次调用里派发，在下一轮派发（实测）。
- **每播完一次派发一次**：同一个动画播完之后再加 `animations`、再开始，同一个监听器再收到一次（实测）。
- [`stopAnimation(true)`](stopanimation.md) 不派发（实测）。
- [`pausesOnCompletion`](pausesoncompletion.md) 是 `true` 时播到头不派发（实测），要等调了 `stopAnimation(false)` 和 `finishAnimationAtPosition()`。
- 动画在走时代码里没有保存它，它也不会被回收，`finish` 照常派发给原来的监听器（实测）。
- 类型定义里，`addEventListener()` 只接受 `'finish'` 和 `'runningchange'`。运行时监听别的名字不会报错：它被当成自定义事件，只有自己用 `dispatchEvent()` 派发时才会触发（实测）。

## 示例

```js
const sheet = new UIView();
const animator = new UIViewPropertyAnimator(0.3, {
  animations() { sheet.alpha = 0; },
});
animator.addEventListener('finish', (e) => {
  if (e.position === 'end') sheet.removeFromSuperview();
});
animator.startAnimation();
```

**效果**：淡出播完后，`sheet` 从视图树里移除。

## 对应的 iOS API

`-[UIViewImplicitlyAnimating addCompletion:]` 加的 block。ObjC 的完成 block 在动画结束时被清掉，每次播之前要重新加；这里的监听器一直有效，每次播完都收到。

## 参见

- [`UIViewAnimatingEvent`](../ui-view-animating-event.md)
- [`runningchange`](runningchange-event.md)
