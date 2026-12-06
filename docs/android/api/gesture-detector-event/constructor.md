---
type: reference
---

# `GestureDetectorEvent()` 构造函数

**`GestureDetectorEvent()`** 构造函数创建一个 [`GestureDetectorEvent`](../gesture-detector-event.md)。

识别器派发事件时运行时自己创建它。App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 语法

```
new GestureDetectorEvent(type)
new GestureDetectorEvent(type, { motionEvent, cancelable })
```

### 参数

**`type`**

事件名，字符串。

**`options.motionEvent`**

可选，对应 [`motionEvent`](motionevent.md)：一个 [`MotionEvent`](../motion-event.md)，或者 `null`。原样保存，不复制。不传是 `null`。

**`options.cancelable`**

布尔值，可选，默认 `false`。

### 返回值

新建的 `GestureDetectorEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'GestureDetectorEvent': 1 argument required, but only 0 present.`
- `motionEvent` 不是 `MotionEvent` 也不是 `null`，比如传普通对象：`GestureDetectorEvent: init.motionEvent must be null or a MotionEvent, got an Object`。
- 不带 `new`，当成函数调用。

## 示例

```js
const detector = new GestureDetector();
detector.addEventListener('down', (e) => {
  console.log(e.motionEvent === touch);
});
const touch = new MotionEvent('touchstart', { pointers: [{ x: 10, y: 10 }], actionIndex: 0 });
detector.dispatchEvent(new GestureDetectorEvent('down', { motionEvent: touch }));
```

**结果**：控制台输出 `true`。`dispatchEvent()` 只调用 JS 里的监听器。

## 对应的 Android API

没有对应的系统 API。识别器的回调到来时，运行时把回调收到的 `MotionEvent` 放进事件对象。

## 参见

- [`GestureDetectorEvent`](../gesture-detector-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
