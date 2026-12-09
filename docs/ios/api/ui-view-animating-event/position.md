---
type: reference
native: UIViewAnimatingPosition
---

# `UIViewAnimatingEvent`：`position` 属性

**`position`** 属性说明动画结束时，视图停在动画的哪个位置。

## 值

字符串，下面三个之一：

| 取值 | 含义 |
| --- | --- |
| `'end'` | 视图停在终点，也就是 `animations` 里写的值。正着播完，或者 [`finishAnimationAtPosition('end')`](../ui-view-property-animator/finishanimationatposition.md) |
| `'start'` | 视图回到起点，也就是动画开始前的值。[`isReversed`](../ui-view-property-animator/isreversed.md) 是 `true` 时倒着播完，或者 `finishAnimationAtPosition('start')` |
| `'current'` | 视图停在结束那一刻的样子。`finishAnimationAtPosition('current')` |

- 只读。给它赋值抛 `TypeError`。
- 用 [`new`](constructor.md) 创建时必须给。

## 示例

```js
const drawer = new UIView();
const animator = new UIViewPropertyAnimator(0.3, {
  animations() { drawer.alpha = 0; },
});
animator.addEventListener('finish', (e) => {
  if (e.position === 'end') drawer.removeFromSuperview();
});
animator.startAnimation();
```

**效果**：动画正着播完后，`drawer` 从视图树里移除；倒着播回起点时留着。

## 对应的 iOS API

`addCompletion:` 的 block 收到的 `UIViewAnimatingPosition`。`UIViewAnimatingPositionEnd` 写成 `'end'`，`UIViewAnimatingPositionStart` 写成 `'start'`，`UIViewAnimatingPositionCurrent` 写成 `'current'`。

## 参见

- [`finish`](../ui-view-property-animator/finish-event.md)：带这个属性的事件
