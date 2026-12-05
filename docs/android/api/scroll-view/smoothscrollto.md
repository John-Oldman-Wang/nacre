---
type: reference
native: "android.widget.ScrollView#smoothScrollTo"
---

# `ScrollView`：`smoothScrollTo()` 方法

**`smoothScrollTo()`** 方法带着动画滚到一个纵向位置。

## 语法

```
smoothScrollTo(y)
```

### 参数

**`y`**

要滚到的位置，单位是 [dp](../units.md)，和 [`scrollY`](../view/scrolly.md) 一样。按 `Number()` 转换。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'smoothScrollTo': 1 argument required, but only 0 present.`
- 不是有限的数：比如 `smoothScrollTo: expected a finite number, got "x"`。

## 说明

- `ScrollView` 在页面上、排过版时：不当场到位，一路滚过去，路上派发很多次 [`scroll`](../view/scroll-event.md)。到了之后 `scrollY` 读到的正好是 `y`。在 Pixel 6（Android 17）上，从 200 dp 滚到 1200 dp 用了不到 2 秒。
- 视图自由时，或者刚放进页面、还没排版时：等于写 `scrollY = y`，没有动画。
- `y` 超出内容的范围时，停在能滚到的最远处。

## 示例

```js
const scroller = new ScrollView();
const toTop = new TextView();
toTop.text = '回到顶部';
toTop.addEventListener('click', () => {
  scroller.smoothScrollTo(0);
});
```

**效果**：`scroller` 和 `toTop` 都放进页面后，点「回到顶部」，`scroller` 带着动画滚回最上面。

## 对应的 Android API

`ScrollView.smoothScrollTo(int x, int y)`。JS 只收纵向的位置，单位是 dp。

## 参见

- [`scrollY`](../view/scrolly.md)：不带动画，直接滚到
- [`fullScroll()`](fullscroll.md)：滚到最上面或最下面
- [`scrollToDescendant()`](scrolltodescendant.md)：滚到让某个视图露出来
