---
type: reference
native: UITimingCurveProvider.springTimingParameters
---

# `UICubicTimingParameters`：`springTimingParameters` 属性

**`springTimingParameters`** 属性是这条速度曲线里的弹簧部分。

## 值

[`UISpringTimingParameters`](../ui-spring-timing-parameters.md) 或 `null`。

- 只读。
- `UICubicTimingParameters` 上读出来是 `null`（实测）。

## 示例

```js
const curve = new UICubicTimingParameters({ animationCurve: 'easeIn' });
console.log(curve.springTimingParameters);
```

**结果**：输出 `null`。

## 对应的 iOS API

协议 `UITimingCurveProvider` 的 `springTimingParameters`。

## 参见

- [`cubicTimingParameters`](cubictimingparameters.md)
