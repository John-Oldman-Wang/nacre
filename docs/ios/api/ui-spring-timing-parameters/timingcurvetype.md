---
type: reference
native: UITimingCurveProvider.timingCurveType
---

# `UISpringTimingParameters`：`timingCurveType` 属性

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
- `UISpringTimingParameters` 上读出来是 `'spring'`（实测）。

## 示例

```js
const spring = new UISpringTimingParameters({ dampingRatio: 0.7 });
console.log(spring.timingCurveType);
```

**结果**：输出 `spring`。

## 对应的 iOS API

协议 `UITimingCurveProvider` 的 `timingCurveType`。

## 参见

- [`UICubicTimingParameters`](../ui-cubic-timing-parameters/timingcurvetype.md) 的 `timingCurveType`
