---
type: reference
native: UITimingCurveProvider.springTimingParameters
---

# `UISpringTimingParameters`：`springTimingParameters` 属性

**`springTimingParameters`** 属性是这条速度曲线里的弹簧部分。

## 值

[`UISpringTimingParameters`](../ui-spring-timing-parameters.md) 或 `null`。

- 只读。
- `UISpringTimingParameters` 上读出来是它自己（实测）。

## 示例

```js
const spring = new UISpringTimingParameters({ dampingRatio: 0.7 });
console.log(spring.springTimingParameters !== null);
```

**结果**：输出 `true`。

## 对应的 iOS API

协议 `UITimingCurveProvider` 的 `springTimingParameters`。

## 参见

- [`cubicTimingParameters`](cubictimingparameters.md)
