---
type: reference
native: "android.animation.Animator$AnimatorListener#onAnimationRepeat"
---

# `Animator`：`repeat` 事件

**`repeat`** 事件在 animator 播完一遍、开始重复下一遍时派发。

## 语法

```
animator.addEventListener('repeat', (event) => { })
```

## 事件对象

[`Event`](../../../api/event.md)。`target` 是这个 animator，不能取消，不带别的数据。

## 什么时候派发

- [`repeatCount`](../value-animator/repeatcount.md) 大于 0 时，每开始重复一遍派发一次。`repeatCount` 是 1 时，事件依次是 `start`、`repeat`、`end`。
- `repeatCount` 是 `Infinity` 时一直派发，直到调 [`cancel()`](cancel.md)。
- 在稍后派发。

## 示例

```js
const blink = new ValueAnimator({ values: [1, 0], duration: 200, repeatCount: 3 });
let rounds = 1;
blink.addEventListener('repeat', () => { rounds++; });
blink.addEventListener('end', () => { console.log('播了', rounds, '遍'); });
blink.start();
```

**结果**：大约 800 毫秒后控制台输出 `播了 4 遍`。

## 对应的 Android API

`Animator.AnimatorListener.onAnimationRepeat()`。

## 参见

- [`repeatCount`](../value-animator/repeatcount.md)、[`repeatMode`](../value-animator/repeatmode.md)
