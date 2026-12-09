---
type: reference
native: UICubicTimingParameters.animationCurve
---

# `UICubicTimingParameters`：`animationCurve` 属性

**`animationCurve`** 属性是创建时给的系统曲线名。

## 值

字符串：`'easeInOut'`、`'easeIn'`、`'easeOut'`、`'linear'` 之一；或者 `null`。

- 只读。给它赋值抛 `TypeError`（实测）。
- 用 `animationCurve` 创建的，读出来是那个名字（实测）。
- 用控制点创建的，读出来是 `null`（实测）。曲线的形状看 [`controlPoint1`](controlpoint1.md) 和 [`controlPoint2`](controlpoint2.md)。
- 不带参数创建的，读出来也是 `null`（实测）：系统默认的曲线不是这四条之一。

## 示例

```js
const curve = new UICubicTimingParameters({ animationCurve: 'easeOut' });
console.log(curve.animationCurve);
```

**结果**：输出 `easeOut`。

## 对应的 iOS API

`UICubicTimingParameters.animationCurve`。`UIViewAnimationCurveEaseInOut` 写成 `'easeInOut'`，`UIViewAnimationCurveEaseIn` 写成 `'easeIn'`，`UIViewAnimationCurveEaseOut` 写成 `'easeOut'`，`UIViewAnimationCurveLinear` 写成 `'linear'`。

## 参见

- [`timingCurveType`](timingcurvetype.md)：区分是系统曲线还是控制点定义的曲线
