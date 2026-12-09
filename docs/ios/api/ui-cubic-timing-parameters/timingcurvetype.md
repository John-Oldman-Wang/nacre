---
type: reference
native: UITimingCurveProvider.timingCurveType
---

# `UICubicTimingParameters`：`timingCurveType` 属性

**`timingCurveType`** 属性说明这是哪一种速度曲线。

## 值

字符串，下面四个之一：

| 取值 | 含义 |
| --- | --- |
| `'builtin'` | 系统自带的曲线（`animationCurve`） |
| `'cubic'` | 两个控制点定义的三次贝塞尔曲线 |
| `'spring'` | 弹簧 |
| `'composed'` | 三次曲线和弹簧组合在一起 |

- 只读。
- 用控制点创建的是 `'cubic'`（实测）。用系统曲线名创建的是 `'builtin'`，不带参数创建的也是 `'builtin'`（实测）。

## 示例

```js
const curve = new UICubicTimingParameters({
  controlPoint1: { x: 0.25, y: 0.5 },
  controlPoint2: { x: 0.75, y: 1 },
});
console.log(curve.timingCurveType);
```

**结果**：输出 `cubic`。

## 对应的 iOS API

协议 `UITimingCurveProvider` 的 `timingCurveType`。

## 参见

- [`UISpringTimingParameters`](../ui-spring-timing-parameters/timingcurvetype.md) 的 `timingCurveType`
