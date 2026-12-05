---
type: reference
native: "android.widget.HorizontalScrollView#setSmoothScrollingEnabled"
---

# `HorizontalScrollView`：`isSmoothScrollingEnabled` 属性

**`isSmoothScrollingEnabled`** 属性决定 [`fullScroll()`](fullscroll.md)、[`pageScroll()`](pagescroll.md)、[`arrowScroll()`](arrowscroll.md) 滚动时带不带动画。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`：带动画滚过去。
- 写入时按 `Boolean()` 转换。
- 是 `false` 时，这三个方法当场滚到位，调用之后马上读 [`scrollX`](../view/scrollx.md) 就是新的位置。

## 示例

```js
const strip = new HorizontalScrollView();
strip.isSmoothScrollingEnabled = false;
```

**效果**：`strip` 放进页面后，调 `strip.fullScroll('left')` 当场回到最左边，读 `strip.scrollX` 是 0。

## 对应的 Android API

`HorizontalScrollView.setSmoothScrollingEnabled(boolean)` 和 `isSmoothScrollingEnabled()`。

## 参见

- [`fullScroll()`](fullscroll.md)、[`pageScroll()`](pagescroll.md)、[`arrowScroll()`](arrowscroll.md)
