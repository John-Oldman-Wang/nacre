---
type: reference
native: "android.view.VelocityTracker#addMovement"
---

# `VelocityTracker`：`addMovement()` 方法

**`addMovement()`** 方法记下一个触摸事件。速度由记下的这些事件算出。

## 语法

```
addMovement(event)
```

### 参数

**`event`**

一个 [`MotionEvent`](../motion-event.md)：视图的触摸事件监听器收到的，或者用 [`new MotionEvent()`](../motion-event/constructor.md) 自己造的。要求：

- `type` 是 `'touchstart'`、`'touchmove'`、`'touchend'`、`'touchcancel'` 之一。
- `pointers` 里至少有一根手指，每根手指的 `x`、`y` 是有限的数（dp）。
- 手指的 `id` 在 0 到 31 之间，不重复。没写 `id` 的，用它在数组里的下标。
- 有两根以上手指的 `touchstart`、`touchend` 要给 `actionIndex`，说明是哪一根按下或抬起，而且在 `pointers` 的范围里。只有一根手指时可以不给。
- `history` 里每个采样的手指个数和 `pointers` 一样。

视图收到的触摸事件都满足这些要求，直接交给它就行。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'addMovement': 1 argument required, but only 0 present.`
- 不是 `MotionEvent`，比如传普通对象：`addMovement: expected a MotionEvent, got Object`。
- 事件名不是四个触摸事件之一，比如 `'click'`：`addMovement: the event type must be touchstart, touchmove, touchend or touchcancel, got "click"`。
- 没有手指：`addMovement: the MotionEvent has no pointers`。
- 两根以上手指的 `touchstart`、`touchend` 没给 `actionIndex`：`addMovement: a touchstart with 2 pointers needs an actionIndex`。
- 手指的字段转不成有限的数，比如 `addMovement: pointers[0].x: expected a finite number, got "abc"`。字符串里的数照常转换：`x: '5'` 得到 5。
- 手指的 `toolType` 不认识：`addMovement: pointers[0].toolType has no value "pen"; expected one of: unknown / finger / stylus / mouse / eraser`。
- `history` 里某个采样的 `pointers` 不是数组，或者 `eventTime` 转不成有限的数。

**`RangeError`**

- `actionIndex` 超出手指的个数：`addMovement: actionIndex 1 is out of range for 1 pointer(s)`。
- 手指的 `id` 不在 0 到 31 之间：`addMovement: pointers[0].id must be between 0 and 31, got 32`。
- 两根手指的 `id` 一样：`addMovement: pointers[1].id 1 is used by another pointer`。
- `history` 里某个采样的手指个数不对：`addMovement: history[0] has 2 pointer(s), but the event has 1`。

抛了之后，这个事件不记，之前记下的数据不变。

## 说明

- 第一根手指按下的 `touchstart`（`pointers` 里只有一根手指）让它忘掉之前记下的全部数据，从这一刻重新算。
- 事件的 [`history`](../motion-event/history.md) 里的采样一起算进去：只交最后一个事件、把前面的位置放在 `history` 里，算出的速度一样。在 Pixel 6（Android 17）上实测：每 10 毫秒往下 20 dp 的四个采样放在 `history` 里、只交一个事件，算出约 2000 dp/秒。
- 坐标按 dp 算，所以速度是 dp/秒。
- 抬起的 `touchend` 也要交给它：松手那一刻的位置会算进去。交了 `touchend` 之后照样能读速度。

## 示例

```js
const strip = new TextView();
strip.text = '滑一下';
const tracker = new VelocityTracker();
strip.addEventListener('touchstart', (e) => tracker.addMovement(e));
strip.addEventListener('touchmove', (e) => tracker.addMovement(e));
strip.addEventListener('touchend', (e) => {
  tracker.addMovement(e);
  const v = tracker.getVelocity();
  if (v !== null) console.log(Math.round(v.x), Math.round(v.y));
});
```

**效果**：`strip` 放进页面后，手指往右滑一下再抬起，控制台输出松手时的速度，第一个数是正的。在 Pixel 6（Android 17）上，305 毫秒滑过 300 像素读到约 381 dp/秒。

```js
try {
  new VelocityTracker().addMovement(new MotionEvent('touchmove'));
} catch (err) {
  console.log(String(err));
}
```

**结果**：控制台输出 `TypeError: addMovement: the MotionEvent has no pointers`。

## 对应的 Android API

`VelocityTracker.addMovement(MotionEvent)`。这里也收 JS 自己造的事件，坐标是 dp。

## 参见

- [`getVelocity()`](getvelocity.md)
- [`MotionEvent()`](../motion-event/constructor.md)：自己造触摸事件
