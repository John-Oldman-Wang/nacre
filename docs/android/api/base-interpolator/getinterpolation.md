---
type: reference
native: "android.view.animation.BaseInterpolator#getInterpolation"
---

# `BaseInterpolator`：`getInterpolation()` 方法

**`getInterpolation()`** 方法给一个时间的进度，按插值器的曲线算出值的进度。

## 语法

```
getInterpolation(input)
```

### 参数

**`input`**

时间的进度，0 是动画开始，1 是一遍结束。按 `Number()` 转换：`'0.5'` 得到 0.5。

### 返回值

一个数，值的进度。多数曲线在 0 时是 0、在 1 时是 1。会先往回退或冲过头的曲线，中途可以小于 0 或大于 1。

结果按 32 位浮点数算，可能和十进制的数差一点点。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'getInterpolation': 1 argument required, but only 0 present.`
- `input` 不是有限的数：`getInterpolation: expected a finite number, got "x"`。

## 说明

动画用插值器时，每一帧拿时间的进度调一次曲线，用结果在 `values` 之间取值：结果是 0 取第一个值，是 1 取最后一个值，是 1.1 就冲过最后一个值 10%。

在子类里覆写这个方法不改变动画的曲线，见[继承插值器](../base-interpolator.md#继承插值器)。

## 示例

```js
const overshoot = new OvershootInterpolator();
console.log(overshoot.getInterpolation(0.8) > 1, overshoot.getInterpolation(1));
```

**结果**：控制台输出 `true 1`。播到 80% 的时间时已经冲过了终点，最后回到终点。

## 对应的 Android API

`TimeInterpolator.getInterpolation(float)`。

## 参见

- [`BaseInterpolator`](../base-interpolator.md)：全部曲线
- [`animatedFraction`](../value-animator/animatedfraction.md)：动画当前经过曲线的进度
