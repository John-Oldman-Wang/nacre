---
type: reference
native: "android.widget.ScrollView#setSmoothScrollingEnabled"
---

# `ScrollView`：`isSmoothScrollingEnabled` 属性

**`isSmoothScrollingEnabled`** 属性决定 [`fullScroll()`](fullscroll.md)、[`pageScroll()`](pagescroll.md)、[`arrowScroll()`](arrowscroll.md) 滚动时带不带动画。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`：带动画滚过去。
- 写入时按 `Boolean()` 转换。
- 是 `false` 时，这三个方法当场滚到位，调用之后马上读 [`scrollY`](../view/scrolly.md) 就是新的位置。

## 示例

```js
const scroller = new ScrollView();
scroller.isSmoothScrollingEnabled = false;
```

**效果**：`scroller` 放进页面后，调 `scroller.fullScroll('down')` 当场到底，读 `scroller.scrollY` 是能滚到的最大值。

## 对应的 Android API

`ScrollView.setSmoothScrollingEnabled(boolean)` 和 `isSmoothScrollingEnabled()`。

## 参见

- [`fullScroll()`](fullscroll.md)、[`pageScroll()`](pagescroll.md)、[`arrowScroll()`](arrowscroll.md)
