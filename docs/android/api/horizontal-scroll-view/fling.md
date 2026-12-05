---
type: reference
native: "android.widget.HorizontalScrollView#fling"
---

# `HorizontalScrollView`：`fling()` 方法

**`fling()`** 方法让 `HorizontalScrollView` 以一个初速度滚出去，然后慢慢停下，和用户的手指快速甩一下一样。

## 语法

```
fling(velocityX)
```

### 参数

**`velocityX`**

初速度，单位是 dp/秒。正数往右滚（右边的内容露出来），负数往左滚。按 `Number()` 转换。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'fling': 1 argument required, but only 0 present.`
- 不是有限的数：比如 `fling: expected a finite number, got NaN`。

**`DOMException`**

`name` 是 `InvalidStateError`：`HorizontalScrollView` 是自由的，没放进页面。`Failed to execute 'fling': the view is not attached to an activity`

## 说明

- 滚动的路上派发很多次 [`scroll`](../view/scroll-event.md)。
- 到了内容的头上就停。

## 示例

```js
const strip = new HorizontalScrollView();
const flingButton = new TextView();
flingButton.text = '甩一下';
flingButton.addEventListener('click', () => {
  strip.fling(2000);
});
```

**效果**：`strip` 和 `flingButton` 都放进页面后，点「甩一下」，`strip` 往右滚出一段，越来越慢，然后停下。

## 对应的 Android API

`HorizontalScrollView.fling(int velocityX)`。Java 是像素/秒，JS 是 dp/秒。

## 参见

- [`smoothScrollTo()`](smoothscrollto.md)：滚到一个确定的位置
- [`scroll`](../view/scroll-event.md) 事件
