---
type: reference
native: "android.view.VelocityTracker#clear"
---

# `VelocityTracker`：`clear()` 方法

**`clear()`** 方法忘掉记下的全部数据。

## 语法

```
clear()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

无。

## 说明

- 调过之后，[`getVelocity()`](getvelocity.md) 返回 `null`，直到再交给它事件。
- 每段手势开始时不用调它：第一根手指按下的 `touchstart` 交给 [`addMovement()`](addmovement.md) 时，它自己忘掉之前的数据。手势被打断（收到 `touchcancel`）、不想让这一段的数据留到下次读时，调它。

## 示例

```js
const card = new TextView();
const tracker = new VelocityTracker();
card.addEventListener('touchmove', (e) => tracker.addMovement(e));
card.addEventListener('touchcancel', () => {
  tracker.clear();
  console.log(tracker.getVelocity());
});
```

**效果**：`card` 放进 [`ScrollView`](../scroll-view.md) 后，按在它上面往上划，手势被 `ScrollView` 拿走时，控制台输出 `null`。

## 对应的 Android API

`VelocityTracker.clear()`。

## 参见

- [`addMovement()`](addmovement.md)
