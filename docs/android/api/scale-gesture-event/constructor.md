---
type: reference
---

# `ScaleGestureEvent()` 构造函数

**`ScaleGestureEvent()`** 构造函数创建一个 [`ScaleGestureEvent`](../scale-gesture-event.md)。

识别器派发事件时运行时自己创建它。App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 语法

```
new ScaleGestureEvent(type)
new ScaleGestureEvent(type, { scaleFactor, focusX, focusY, currentSpan, currentSpanX, currentSpanY, previousSpan, previousSpanX, previousSpanY, timeDelta, eventTime, cancelable })
```

### 参数

**`type`**

事件名，字符串。

**`options.scaleFactor`**

可选，对应 [`scaleFactor`](scalefactor.md)。按 `Number()` 转换。不传是 `1`。

**`options.focusX`**、**`options.focusY`**、**`options.currentSpan`**、**`options.currentSpanX`**、**`options.currentSpanY`**、**`options.previousSpan`**、**`options.previousSpanX`**、**`options.previousSpanY`**

可选，对应同名的属性，dp。按 `Number()` 转换。不传是 `0`。

**`options.timeDelta`**、**`options.eventTime`**

可选，对应 [`timeDelta`](timedelta.md) 和 [`eventTime`](eventtime.md)，毫秒。按 `Number()` 转换。不传是 `0`。

**`options.cancelable`**

布尔值，可选，默认 `false`。

### 返回值

新建的 `ScaleGestureEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'ScaleGestureEvent': 1 argument required, but only 0 present.`
- 某个数转不成有限的数，比如 `ScaleGestureEvent: init.scaleFactor must be a finite number, got "abc"`。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new ScaleGestureEvent('scale');
console.log(event.scaleFactor, event.focusX, event.currentSpan);
```

**结果**：控制台输出 `1 0 0`。

```js
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  console.log('倍数', e.scaleFactor);
});
scaler.dispatchEvent(new ScaleGestureEvent('scale', { scaleFactor: 1.2, focusX: 100, focusY: 200 }));
```

**结果**：控制台输出 `倍数 1.2`。`dispatchEvent()` 只调用 JS 里的监听器。

## 对应的 Android API

没有对应的系统 API。识别器的回调到来时，运行时把识别器这一刻的读数放进事件对象。

## 参见

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)
