---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#smoothScrollBy"
---

# `RecyclerView`：`smoothScrollBy()` 方法

**`smoothScrollBy()`** 方法让列表带动画地滚一段距离。

## 语法

```
smoothScrollBy(dx, dy)
smoothScrollBy(dx, dy, { duration })
```

### 参数

**`dx`**

横着滚多远，数，单位是 [dp](../units.md)。正数让内容往左走，负数相反。

**`dy`**

竖着滚多远，数，单位是 dp。正数让内容往上走，负数相反。

**`options.duration`**

可选。滚多久，整数，单位是毫秒，0 或更大，小数向零取整。不给时系统按距离定。

整个 options 是 `null` 或 `undefined` 时等于空对象。

### 返回值

无（`undefined`）。

### 异常

先查参数，再查列表在不在页面上。

**`TypeError`**

- 少传了参数：`Failed to execute 'smoothScrollBy': 2 arguments required, but only 1 present.`
- `dx`、`dy` 不是有限的数：比如 `smoothScrollBy: expected a finite number, got "x"`。
- options 不是对象：`smoothScrollBy: the options are not an object`。
- `duration` 不是有限的数：比如 `smoothScrollBy: duration: expected a finite number, got "x"`。

**`RangeError`**

`duration` 是负数：`smoothScrollBy: duration: expected an integer not less than 0, got -1`。

**`DOMException`**

`InvalidStateError`：列表自由时，`Failed to execute 'smoothScrollBy': the view is not attached to an activity`。

## 说明

- 滚的时候 [`scrollState`](scrollstate.md) 是 `'settling'`，停下后是 `'idle'`。
- 滚动中调 [`stopScroll()`](stopscroll.md)，当场停下。
- 列表设了 [`snap`](snap.md) 时，滚完还会对齐：在 Pixel 6（Android 17）上，一页一屏宽的翻页列表滚三成页，停下时弹回这一页；滚七成页，停到下一页。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = Array.from({ length: 100 }, (_, i) => 'row' + i);

const more = new TextView();
more.text = '往下两格';
more.addEventListener('click', () => {
  list.smoothScrollBy(0, 128, { duration: 200 });
});
```

**效果**：列表和 `more` 放进页面后，每点一次，列表在 200 毫秒里往下滚 128 dp。每项 64 dp 高时正好两格。

## 对应的 Android API

`RecyclerView.smoothScrollBy(int dx, int dy, Interpolator interpolator, int duration)`。Java 是像素，这里是 dp；不给 `duration` 时相当于 Java 的 `UNDEFINED_DURATION`。

## 参见

- [`scrollBy()`](scrollby.md)：当场滚，不带动画
- [`stopScroll()`](stopscroll.md)：停下
