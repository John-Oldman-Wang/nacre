---
type: reference
native: "android.view.GestureDetector#onTouchEvent"
---

# `GestureDetector`：`view` 属性

**`view`** 属性是识别器看的那个视图：这个视图放进页面之后，它上面的触摸交给识别器。

## 值

一个 [`View`](../view.md)，或者 `null`。

- 可读：是。
- 可写：是。任何时候都能写，视图自由时也能写。
- 默认值：`null`，不看任何视图。
- 写一个视图：识别器挂到这个视图上。视图放进页面之后，识别器开始工作；视图拿下来，识别器停下，放回去接着工作。
- 写另一个视图：识别器从原来的视图移到新的视图上。一个识别器同一时刻只看一个视图。
- 写 `null` 或 `undefined`：识别器从视图上拿下来，读回 `null`。
- 一个视图可以挂几个识别器，比如一个 `GestureDetector` 加一个 [`ScaleGestureDetector`](../scale-gesture-detector.md)，各自收到同样的触摸。
- 视图持有挂在它上面的识别器：识别器挂上之后，不用另外保存它的引用。
- 识别器上有监听器时，手指在这个视图上按下之后，整段手势交给这个视图，父视图收不到。识别器上一个监听器都没有时，视图不会因为它拿下手势。

### 写错时

不是视图（普通对象、数）：抛 `TypeError: Failed to set the 'view' property on 'GestureDetector': the value is not of type 'View'.`，值不变。

## 示例

```js
const first = new TextView();
const second = new TextView();
const detector = new GestureDetector();
detector.view = first;
detector.view = second;
console.log(detector.view === second);
detector.view = null;
console.log(detector.view);
```

**结果**：控制台输出 `true`，再输出 `null`。识别器先挂到 `first`，再移到 `second`，最后拿下来。

```js
const list = new LinearLayout();
list.orientation = 'vertical';
const detector = new GestureDetector();
detector.addEventListener('singletapup', (e) => {
  const touch = e.motionEvent;
  if (touch !== null) console.log('点在', touch.pointers[0].y.toFixed(0), 'dp 的高度');
});
detector.view = list;
```

**效果**：`list` 放进页面后，点它的任何地方（子视图没有拿下手势的话），控制台输出点的位置离 `list` 顶边多高。

## 对应的 Android API

Java 要在视图的 `onTouchEvent()` 或 `OnTouchListener` 里自己调 `detector.onTouchEvent(event)`，把每个触摸事件交给识别器。这里写 `detector.view = view`，触摸由运行时交给识别器。

## 参见

- [`GestureDetector`](../gesture-detector.md#识别器挂在视图上)
- [`disallowsParentIntercept`](../view/disallowsparentintercept.md)：不让能滚动的父视图拿走手势
