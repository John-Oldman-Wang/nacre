---
type: reference
native: UICubicTimingParameters.controlPoint1
---

# `UICubicTimingParameters`：`controlPoint1` 属性

**`controlPoint1`** 属性是三次贝塞尔速度曲线的第一个控制点。

## 值

[`CGPoint`](../cg-point.md)。横坐标是时间的比例，纵坐标是进度的比例，曲线从 (0, 0) 到 (1, 1)。

- 只读。
- 用控制点创建的，读出来是创建时给的点（实测）。
- 用系统曲线名创建的，读出来是那条曲线的控制点：`'easeIn'` 的两个控制点约为 (0.42, 0) 和 (1, 1)（实测）。不带参数创建的，两个控制点约为 (0.25, 0.1) 和 (0.25, 1)（实测）。
- 系统存的是单精度的数，读出来可能带误差：0.1 读成 `0.10000000149011612`（实测）。
- 每次读得到一个新的 `CGPoint`。

## 示例

```js
const curve = new UICubicTimingParameters({
  controlPoint1: { x: 0.25, y: 0.5 },
  controlPoint2: { x: 0.75, y: 1 },
});
console.log(String(curve.controlPoint1));
```

**结果**：输出 `CGPoint(0.25, 0.5)`。

## 对应的 iOS API

`UICubicTimingParameters.controlPoint1`。

## 参见

- [`controlPoint2`](controlpoint2.md)
