---
type: reference
native: "-[UICubicTimingParameters initWithControlPoint1:controlPoint2:]"
---

# `UICubicTimingParameters()` 构造函数

**`UICubicTimingParameters()`** 构造函数创建一条速度曲线。

## 语法

```
new UICubicTimingParameters()
new UICubicTimingParameters({ animationCurve })
new UICubicTimingParameters({ controlPoint1, controlPoint2 })
```

### 参数

两种给法选一种。都不给时是系统默认的曲线：控制点约为 (0.25, 0.1) 和 (0.25, 1)，[`animationCurve`](animationcurve.md) 是 `null`，[`timingCurveType`](timingcurvetype.md) 是 `'builtin'`（实测）。

**`options.animationCurve`**

系统自带的四条曲线之一：

| 取值 | 效果 |
| --- | --- |
| `'easeInOut'` | 开头和结尾慢，中间快 |
| `'easeIn'` | 开头慢，之后加速 |
| `'easeOut'` | 开头快，结尾减速 |
| `'linear'` | 全程匀速 |

**`options.controlPoint1`**、**`options.controlPoint2`**

三次贝塞尔曲线的两个控制点，[`CGPoint`](../cg-point.md) 或者字段齐全的普通对象。曲线从 (0, 0) 到 (1, 1)。两个必须一起给。

### 返回值

新建的 `UICubicTimingParameters`。

### 异常

**`TypeError`**

| 情况 | 报错 |
| --- | --- |
| `animationCurve` 不认识 | `animationCurve has no value "bounce"; expected one of: …`，后面列出全部取值（实测） |
| 两种给法一起给 | `UICubicTimingParameters: give the curve one way only, got animationCurve and controlPoint1/controlPoint2`（实测） |
| 控制点只给了一个 | `UICubicTimingParameters: controlPoint1, controlPoint2 go together; controlPoint2 is missing`（实测） |
| 控制点不是点 | `controlPoint1 needs an object with all of: x, y`（实测） |

## 示例

```js
const easeIn = new UICubicTimingParameters({ animationCurve: 'easeIn' });
const custom = new UICubicTimingParameters({
  controlPoint1: { x: 0.25, y: 0.5 },
  controlPoint2: new CGPoint(0.75, 1),
});
console.log(easeIn.animationCurve, String(custom.controlPoint1));
```

**结果**：输出 `easeIn CGPoint(0.25, 0.5)`。

## 对应的 iOS API

`-[UICubicTimingParameters init]`、`-[UICubicTimingParameters initWithAnimationCurve:]`、`-[UICubicTimingParameters initWithControlPoint1:controlPoint2:]`，在 JS 里是同一个构造函数，按给了哪个选项区分。

## 参见

- [`UIViewPropertyAnimator()`](../ui-view-property-animator/constructor.md)：构造函数里也可以直接给 `curve` 或控制点
