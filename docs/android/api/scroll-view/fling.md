---
type: reference
native: "android.widget.ScrollView#fling"
---

# `ScrollView`：`fling()` 方法

**`fling()`** 方法让 `ScrollView` 以一个初速度滚出去，然后慢慢停下，和用户的手指快速甩一下一样。

## 语法

```
fling(velocityY)
```

### 参数

**`velocityY`**

初速度，单位是 dp/秒。正数往下滚（下面的内容露出来），负数往上滚。按 `Number()` 转换。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'fling': 1 argument required, but only 0 present.`
- 不是有限的数：比如 `fling: expected a finite number, got NaN`。

**`DOMException`**

`name` 是 `InvalidStateError`：`ScrollView` 是自由的，没放进页面。`Failed to execute 'fling': the view is not attached to an activity`

## 说明

- 滚动的路上派发很多次 [`scroll`](../view/scroll-event.md)。
- 在 Pixel 6（Android 17）上，2500 dp/秒的初速度滚出去 100 dp 以上。
- 到了内容的头上就停。

## 示例

```js
const scroller = new ScrollView();
const flingButton = new TextView();
flingButton.text = '甩一下';
flingButton.addEventListener('click', () => {
  scroller.fling(2500);
});
```

**效果**：`scroller` 和 `flingButton` 都放进页面后，点「甩一下」，`scroller` 往下滚出一段，越来越慢，然后停下。

## 对应的 Android API

`ScrollView.fling(int velocityY)`。Java 是像素/秒，JS 是 dp/秒。

## 参见

- [`smoothScrollTo()`](smoothscrollto.md)：滚到一个确定的位置
- [`scroll`](../view/scroll-event.md) 事件
