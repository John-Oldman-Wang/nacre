---
type: reference
---

# `GestureDetectorFlingEvent()` 构造函数

**`GestureDetectorFlingEvent()`** 构造函数创建一个 [`GestureDetectorFlingEvent`](../gesture-detector-fling-event.md)。

识别器派发 `fling` 时运行时自己创建它。App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 语法

```
new GestureDetectorFlingEvent(type)
new GestureDetectorFlingEvent(type, { motionEvent, downEvent, velocityX, velocityY, cancelable })
```

### 参数

**`type`**

事件名，字符串。

**`options.motionEvent`**

可选，对应继承来的 [`motionEvent`](../gesture-detector-event/motionevent.md)：一个 [`MotionEvent`](../motion-event.md)，或者 `null`。不传是 `null`。

**`options.downEvent`**

可选，对应 [`downEvent`](downevent.md)：一个 `MotionEvent`，或者 `null`。不传是 `null`。

**`options.velocityX`**、**`options.velocityY`**

可选，对应 [`velocityX`](velocityx.md)、[`velocityY`](velocityy.md)，dp/秒。按 `Number()` 转换：`'-3'` 得到 `-3`。不传是 `0`。

**`options.cancelable`**

布尔值，可选，默认 `false`。

### 返回值

新建的 `GestureDetectorFlingEvent`。它也是 [`GestureDetectorEvent`](../gesture-detector-event.md) 的实例。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'GestureDetectorFlingEvent': 1 argument required, but only 0 present.`
- `motionEvent` 不是 `MotionEvent` 也不是 `null`：`GestureDetectorFlingEvent: init.motionEvent must be null or a MotionEvent, got an Object`（传的是普通对象时）。
- `downEvent` 不是 `MotionEvent` 也不是 `null`：`GestureDetectorFlingEvent: init.downEvent must be null or a MotionEvent, got an Object`（传的是普通对象时）。
- `velocityX`、`velocityY` 转不成有限的数，比如 `GestureDetectorFlingEvent: init.velocityX must be a finite number, got "abc"`。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new GestureDetectorFlingEvent('fling', { velocityX: 12, velocityY: -3 });
console.log(event.velocityX, event.velocityY);
```

**结果**：控制台输出 `12 -3`。

## 对应的 Android API

没有对应的系统 API。识别器的 `onFling` 回调到来时，运行时把收到的值放进事件对象。

## 参见

- [`GestureDetectorFlingEvent`](../gesture-detector-fling-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)
