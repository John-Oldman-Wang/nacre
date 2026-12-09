---
type: reference
native: UITimingCurveProvider.cubicTimingParameters
---

# `UICubicTimingParameters`：`cubicTimingParameters` 属性

**`cubicTimingParameters`** 属性是这条速度曲线里的三次曲线部分。

## 值

[`UICubicTimingParameters`](../ui-cubic-timing-parameters.md) 或 `null`。

- 只读。
- `UICubicTimingParameters` 上读出来是它自己（实测）。

## 示例

```js
const curve = new UICubicTimingParameters({ animationCurve: 'easeIn' });
console.log(curve.cubicTimingParameters !== null);
```

**结果**：输出 `true`。

## 对应的 iOS API

协议 `UITimingCurveProvider` 的 `cubicTimingParameters`。

## 参见

- [`springTimingParameters`](springtimingparameters.md)
