---
type: reference
native: "android.view.animation.CycleInterpolator#CycleInterpolator(float)"
---

# `CycleInterpolator()` 构造函数

**`CycleInterpolator()`** 构造函数创建一个 [`CycleInterpolator`](../cycle-interpolator.md)。

## 语法

```
new CycleInterpolator(cycles)
```

### 参数

**`cycles`**

必填。摆几个来回，按 `Number()` 转换。可以是小数。

### 返回值

一个新的 `CycleInterpolator`。

### 异常

**`TypeError`**

- 不传参数：`Failed to construct 'CycleInterpolator': 1 argument required, but only 0 present.`
- `cycles` 不是有限的数：`Failed to construct 'CycleInterpolator': expected a finite number, got "x"`。

## 示例

```js
const once = new CycleInterpolator(1);
console.log(once.getInterpolation(0.25));
```

**结果**：控制台输出 `1`：摆一个来回时，四分之一的时间处到达最高点。

## 对应的 Android API

`new CycleInterpolator(float cycles)`。只有一个必填的参数，和 Java 一样直接传，不用 options。

## 参见

- [`CycleInterpolator`](../cycle-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
