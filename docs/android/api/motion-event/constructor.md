---
type: reference
native: "android.view.MotionEvent#obtain"
---

# `MotionEvent()` 构造函数

**`MotionEvent()`** 构造函数创建一个 [`MotionEvent`](../motion-event.md)。

系统派发触摸事件时运行时自己创建它。App 的代码用它造一段触摸数据，交给 [`VelocityTracker`](../velocity-tracker.md) 的 [`addMovement()`](../velocity-tracker/addmovement.md)，或者用 [`dispatchEvent()`](../../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 语法

```
new MotionEvent(type)
new MotionEvent(type, { pointers, actionIndex, downTime, eventTime, history, cancelable })
```

### 参数

**`type`**

事件名，字符串。交给 `addMovement()` 的事件只能是 `'touchstart'`、`'touchmove'`、`'touchend'`、`'touchcancel'`；只用来派发的话，什么名字都行。

**`options.pointers`**

可选，对应 [`pointers`](pointers.md)：屏幕上的手指，一个数组，每一项是一根手指。不传是 `[]`。数组里的对象原样保存，不补默认值，读回的就是写进去的对象。交给 `addMovement()` 时每根手指要有 `x`、`y`（dp），其余字段可以不写：

| 字段 | 不写时 |
| --- | --- |
| `id` | 这根手指在数组里的下标 |
| `pressure` | `1` |
| `size`、`touchMajor`、`touchMinor`、`toolMajor`、`toolMinor`、`orientation` | `0` |
| `toolType` | `'finger'` |

`screenX`、`screenY` 不参与算速度，可以不写。

**`options.actionIndex`**

可选，对应 [`actionIndex`](actionindex.md)：刚按下或刚抬起的手指在 `pointers` 里的下标，整数，或者 `null`。按 `Number()` 转换后去掉小数部分：`'1'` 得到 `1`。不传是 `null`。

**`options.downTime`**、**`options.eventTime`**

可选，对应 [`downTime`](downtime.md) 和 [`eventTime`](eventtime.md)：第一根手指按下的时刻、这次事件的时刻，毫秒，和 `performance.now()` 同一个时钟。按 `Number()` 转换。不传是 `0`。

**`options.history`**

可选，对应 [`history`](history.md)：在这次事件之前攒下的采样，一个数组，每一项是 `{ eventTime, pointers }`，最早的在前。不传是 `[]`。数组里的对象原样保存。

**`options.cancelable`**

布尔值，可选，默认 `false`。

### 返回值

一个新的 `MotionEvent`。`pointers` 和 `history` 是冻结的数组。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'MotionEvent': 1 argument required, but only 0 present.`
- `downTime`、`eventTime`、`actionIndex` 转不成有限的数，比如 `MotionEvent: init.downTime must be a finite number, got "abc"`。
- `pointers`、`history` 不是数组，比如 `MotionEvent: init.pointers must be an array, got 5`。
- 不带 `new`，当成函数调用。

手指的字段写错（`x` 不是数、`id` 超出 0 到 31）在这里不报错，交给 `addMovement()` 时才报，见 [`addMovement()`](../velocity-tracker/addmovement.md#异常)。

## 示例

```js
const tracker = new VelocityTracker();
const start = performance.now();
tracker.addMovement(new MotionEvent('touchstart', {
  pointers: [{ x: 100, y: 300 }],
  actionIndex: 0,
  downTime: start,
  eventTime: start,
}));
for (let i = 1; i <= 5; i++) {
  tracker.addMovement(new MotionEvent('touchmove', {
    pointers: [{ x: 100 + i * 10, y: 300 }],
    downTime: start,
    eventTime: start + i * 10,
  }));
}
const v = tracker.getVelocity();
if (v !== null) console.log(Math.round(v.x), Math.round(v.y));
```

**结果**：控制台输出 `1000 0`：手指每 10 毫秒往右移动 10 dp，也就是每秒 1000 dp。

```js
const label = new TextView();
label.addEventListener('touchstart', (e) => {
  console.log(e.pointers[0].x);
});
label.dispatchEvent(new MotionEvent('touchstart', { pointers: [{ x: 12, y: 8 }], actionIndex: 0 }));
```

**结果**：控制台输出 `12`。`dispatchEvent()` 只调用 JS 里的监听器，系统不会以为有手指按下。

## 对应的 Android API

`MotionEvent.obtain(downTime, eventTime, action, pointerCount, pointerProperties, pointerCoords, …)`。JS 里用事件名代替 `action`，手指的编号、工具和坐标写在同一个对象里，坐标是 dp；历史采样写在 `history` 里，不用 `addBatch()`。

## 参见

- [`VelocityTracker`：`addMovement()`](../velocity-tracker/addmovement.md)：把造的事件交给它算速度
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)
