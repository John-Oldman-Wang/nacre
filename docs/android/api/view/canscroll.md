---
type: reference
native: "android.view.View#canScrollVertically"
---

# `View`：`canScroll()` 方法

**`canScroll()`** 方法返回视图还能不能朝一个方向继续滚。

## 语法

```
canScroll(direction)
```

### 参数

**`direction`**

方向，下面的字符串之一：

| 取值 | 问的是 |
| --- | --- |
| `'up'` | 还能不能往上滚：上面还有没露出来的内容 |
| `'down'` | 还能不能往下滚：下面还有没露出来的内容 |
| `'left'` | 还能不能往左滚 |
| `'right'` | 还能不能往右滚 |

### 返回值

布尔值，或者 `null`。

- `true`：还能朝这个方向滚。
- `false`：已经到头了，或者这个视图不朝这个方向滚。比如竖着滚的 [`ScrollView`](../scroll-view.md) 问 `'right'` 是 `false`。
- 视图自由时是 `null`。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'canScroll': 1 argument required, but only 0 present.`
- 方向写错：`canScroll has no value "forward"; expected one of: up / down / left / right`。视图自由时也检查。

## 说明

在 `ScrollView` 上：滚到最上面时 `canScroll('up')` 是 `false`，滚到最下面时 `canScroll('down')` 是 `false`，中间两个都是 `true`。

## 示例

```js
const scroller = new ScrollView();
scroller.addEventListener('scroll', () => {
  if (scroller.canScroll('down') === false) {
    console.log('到底了');
  }
});
```

**效果**：`scroller` 放进页面后，用户滚到最底下时，控制台输出 `到底了`。

## 对应的 Android API

`View.canScrollVertically(int)` 和 `canScrollHorizontally(int)`。Java 用正负号表示方向：`canScrollVertically(1)` 写成 `canScroll('down')`，`canScrollVertically(-1)` 写成 `canScroll('up')`。

## 参见

- [`scroll`](scroll-event.md) 事件
- [`scrollY`](scrolly.md)
