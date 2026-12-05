---
type: reference
native: "android.view.ScaleGestureDetector#ScaleGestureDetector(Context, ScaleGestureDetector.OnScaleGestureListener)"
---

# `ScaleGestureDetector()` 构造函数

**`ScaleGestureDetector()`** 构造函数创建一个 [`ScaleGestureDetector`](../scale-gesture-detector.md)：还没挂在任何视图上，也没有监听器。

## 语法

```
new ScaleGestureDetector()
```

### 参数

无。多传的参数被忽略。

### 返回值

一个新的 `ScaleGestureDetector`。[`view`](view.md) 是 `null`，[`isInProgress`](isinprogress.md) 是 `null`，[`isQuickScaleEnabled`](isquickscaleenabled.md) 和 [`isStylusScaleEnabled`](isstylusscaleenabled.md) 是 `true`。

### 异常

不带 `new`，当成函数调用：抛 `TypeError`。

## 说明

建出来之后，加监听器、写 `view`，顺序没有关系。视图放进页面之后，识别器开始认这个视图上的缩放。

## 示例

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scaleend', () => {
  console.log('缩放结束');
});
scaler.view = area;
console.log(scaler.isInProgress, scaler.isQuickScaleEnabled);
```

**结果**：控制台先输出 `null true`：`area` 还没放进页面，识别器还没开始工作。`area` 放进页面后，每次缩放结束输出 `缩放结束`。

## 对应的 Android API

`new ScaleGestureDetector(context, listener)`。JS 里不传 `Context` 和监听器对象：监听器用 `addEventListener()` 加；识别器在它的视图放进哪个页面，就用哪个页面的阈值。

## 参见

- [`view`](view.md)
- [`ScaleGestureDetector`](../scale-gesture-detector.md)
