---
type: reference
native: UITimingCurveProvider.cubicTimingParameters
---

# `UISpringTimingParameters`：`cubicTimingParameters` 属性

**`cubicTimingParameters`** 属性是这条速度曲线里的三次曲线部分。

## 值

[`UICubicTimingParameters`](../ui-cubic-timing-parameters.md) 或 `null`。

- 只读。
- `UISpringTimingParameters` 上读出来是 `null`（实测）。

## 示例

```js
const spring = new UISpringTimingParameters({ dampingRatio: 0.7 });
console.log(spring.cubicTimingParameters);
```

**结果**：输出 `null`。

## 对应的 iOS API

协议 `UITimingCurveProvider` 的 `cubicTimingParameters`。

## 参见

- [`springTimingParameters`](springtimingparameters.md)
