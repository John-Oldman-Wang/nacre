---
type: reference
native: "android.widget.HorizontalScrollView#smoothScrollTo"
---

# `HorizontalScrollView`：`smoothScrollTo()` 方法

**`smoothScrollTo()`** 方法带着动画滚到一个横向位置。

## 语法

```
smoothScrollTo(x)
```

### 参数

**`x`**

要滚到的位置，单位是 [dp](../units.md)，和 [`scrollX`](../view/scrollx.md) 一样。按 `Number()` 转换。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'smoothScrollTo': 1 argument required, but only 0 present.`
- 不是有限的数：比如 `smoothScrollTo: expected a finite number, got "x"`。

## 说明

- `HorizontalScrollView` 在页面上、排过版时：一路滚过去，路上派发很多次 [`scroll`](../view/scroll-event.md)。到了之后 `scrollX` 读到的正好是 `x`。在 Pixel 6（Android 17）上，从 0 滚到 900 dp 用了不到 2 秒。
- 视图自由时，或者刚放进页面、还没排版时：等于写 `scrollX = x`，没有动画。
- `x` 超出内容的范围时，停在能滚到的最远处。

## 示例

```js
const strip = new HorizontalScrollView();
const back = new TextView();
back.text = '回到开头';
back.addEventListener('click', () => {
  strip.smoothScrollTo(0);
});
```

**效果**：`strip` 和 `back` 都放进页面后，点「回到开头」，`strip` 带着动画滚回最左边。

## 对应的 Android API

`HorizontalScrollView.smoothScrollTo(int x, int y)`。JS 只收横向的位置，单位是 dp。

## 参见

- [`scrollX`](../view/scrollx.md)：不带动画，直接滚到
- [`fullScroll()`](fullscroll.md)：滚到最左边或最右边
