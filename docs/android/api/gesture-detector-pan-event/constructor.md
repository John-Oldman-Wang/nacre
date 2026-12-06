---
type: reference
---

# `GestureDetectorPanEvent()` 构造函数

**`GestureDetectorPanEvent()`** 构造函数创建一个 [`GestureDetectorPanEvent`](../gesture-detector-pan-event.md)。

识别器派发 `pan` 时运行时自己创建它。App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 语法

```
new GestureDetectorPanEvent(type)
new GestureDetectorPanEvent(type, { motionEvent, downEvent, deltaX, deltaY, cancelable })
```

### 参数

**`type`**

事件名，字符串。

**`options.motionEvent`**

可选，对应继承来的 [`motionEvent`](../gesture-detector-event/motionevent.md)：一个 [`MotionEvent`](../motion-event.md)，或者 `null`。不传是 `null`。

**`options.downEvent`**

可选，对应 [`downEvent`](downevent.md)：一个 `MotionEvent`，或者 `null`。不传是 `null`。

**`options.deltaX`**、**`options.deltaY`**

可选，对应 [`deltaX`](deltax.md)、[`deltaY`](deltay.md)，dp。按 `Number()` 转换。不传是 `0`。

**`options.cancelable`**

布尔值，可选，默认 `false`。

### 返回值

新建的 `GestureDetectorPanEvent`。它也是 [`GestureDetectorEvent`](../gesture-detector-event.md) 的实例。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'GestureDetectorPanEvent': 1 argument required, but only 0 present.`
- `motionEvent` 不是 `MotionEvent` 也不是 `null`：`GestureDetectorPanEvent: init.motionEvent must be null or a MotionEvent, got an Object`（传的是普通对象时）。
- `downEvent` 不是 `MotionEvent` 也不是 `null`：`GestureDetectorPanEvent: init.downEvent must be null or a MotionEvent, got an Object`（传的是普通对象时）。
- `deltaX`、`deltaY` 转不成有限的数，比如 `GestureDetectorPanEvent: init.deltaX must be a finite number, got "abc"`。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new GestureDetectorPanEvent('pan', { deltaX: 12 });
console.log(event instanceof GestureDetectorEvent, event.deltaX, event.deltaY, event.downEvent);
```

**结果**：控制台输出 `true 12 0 null`。

## 对应的 Android API

没有对应的系统 API。识别器的 `onScroll` 回调到来时，运行时把收到的值放进事件对象。

## 参见

- [`GestureDetectorPanEvent`](../gesture-detector-pan-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)
