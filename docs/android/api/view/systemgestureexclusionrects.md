---
type: reference
native: "android.view.View#setSystemGestureExclusionRects"
---

# `View`：`systemGestureExclusionRects` 属性

**`systemGestureExclusionRects`** 属性是视图里的几块矩形：从屏幕左边缘或右边缘往里滑时，起点落在这些矩形里的，这一下滑动交给视图，不当成系统的返回手势。贴着屏幕边缘的滑块、横着滑的轮播图、画板用它。

## 值

数组，每一项是一个矩形 `{ x, y, width, height }`，单位是 [dp](../units.md)，相对视图的左上角。

**`x`**、**`y`**

数，矩形左上角的位置。可以是负数和小数。

**`width`**、**`height`**

数，矩形的宽和高。不能是负数。

- 可读：是。读回的是一个冻结的数组，里面每个矩形也是冻结的对象，四个数是写进去的值。写进去之后再改原来的数组，属性不变。
- 可写：是。视图自由时也能写，放进页面之后生效。
- 默认值：`[]`，不挡系统的返回手势。
- 写 `[]` 去掉。
- 只有 JS 自己会改它，所以没有变化事件。
- 矩形是写死的数，视图的大小变了它不跟着变。要盖住整个视图，在 [`layoutchange`](layoutchange-event.md) 里按 [`frame`](frame.md) 重写。
- 只在手机用手势导航时有用。用三键导航时，从边缘往里滑本来就不是返回。
- 屏幕的每条边上，系统最多让出 200 dp 高，超出的部分不起作用。
- 系统让没让出返回手势**未在真机验证**。

### 写错时

抛异常，值不变：

- 不是数组：抛 `TypeError`，比如只写一个矩形时是 `systemGestureExclusionRects: expected an array of { x, y, width, height }, got Object`。`null` 也是这一种，清空写 `[]`。
- 某一项不是对象：抛 `TypeError`，比如 `systemGestureExclusionRects[0]: expected an object { x, y, width, height }, got 5`。
- 某个矩形少了一项：抛 `TypeError`，比如 `systemGestureExclusionRects[0]: height is required`。
- 某一项不是有限的数：抛 `TypeError`，比如 `systemGestureExclusionRects[0].x: expected a finite number, got "a"`。字符串里的数照常转换：`'40'` 得到 40。
- 宽或高是负数：抛 `RangeError`，比如 `systemGestureExclusionRects[0]: width -1 is negative`。

## 示例

```js
const slider = new View();
slider.systemGestureExclusionRects = [{ x: 0, y: 0, width: 48, height: 48 }];
console.log(JSON.stringify(slider.systemGestureExclusionRects));
```

**结果**：控制台输出 `[{"x":0,"y":0,"width":48,"height":48}]`。

```js
const carousel = new FrameLayout();
carousel.layout = { width: 'matchParent', height: 180 };
carousel.addEventListener('layoutchange', () => {
  const frame = carousel.frame;
  if (frame === null) return;
  carousel.systemGestureExclusionRects = [{ x: 0, y: 0, width: frame.width, height: frame.height }];
});
```

**效果**：`carousel` 放进页面、排好版之后，整块都让出返回手势：用手势导航时，从屏幕边缘在它上面往里滑，这一下滑动交给 `carousel`，不返回。180 dp 没超过一条边 200 dp 的上限。**未在真机验证。**

## 对应的 Android API

`View.setSystemGestureExclusionRects(List<Rect>)` 和 `getSystemGestureExclusionRects()`。Java 的 `Rect` 是左、上、右、下四条边，单位是像素；这里是 `{ x, y, width, height }`，单位是 dp。

## 参见

- [处理返回键和返回手势](../../guides/back.md)
- [`layoutchange` 事件](layoutchange-event.md)、[`frame`](frame.md)：视图排好版之后的大小
- [单位](../units.md)：dp
