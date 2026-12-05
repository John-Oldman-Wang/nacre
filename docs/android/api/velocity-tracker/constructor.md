---
type: reference
native: "android.view.VelocityTracker#obtain"
---

# `VelocityTracker()` 构造函数

**`VelocityTracker()`** 构造函数创建一个 [`VelocityTracker`](../velocity-tracker.md)，还没有记录任何数据。

## 语法

```
new VelocityTracker()
```

### 参数

无。多传的参数被忽略。

### 返回值

一个新的 `VelocityTracker`。还没交给它任何事件时，[`getVelocity()`](getvelocity.md) 返回 `null`。

### 异常

不带 `new`，当成函数调用：抛 `TypeError`。

## 说明

它不属于任何视图或页面，没有页面时也能建、能用。一个 `VelocityTracker` 可以反复用：每次第一根手指按下的 `touchstart` 交给它时，它自动忘掉上一段手势的数据。

没有引用之后自动回收，不需要手动释放。

## 示例

```js
const tracker = new VelocityTracker();
console.log(tracker.getVelocity());
```

**结果**：控制台输出 `null`：还没有数据。

## 对应的 Android API

`VelocityTracker.obtain()`。用完不需要调 `recycle()`。

## 参见

- [`addMovement()`](addmovement.md)：交给它触摸事件
- [`getVelocity()`](getvelocity.md)：读速度
