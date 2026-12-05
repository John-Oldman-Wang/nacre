---
type: reference
native: "android.widget.LinearLayout#LinearLayout(Context)"
---

# `LinearLayout()` 构造函数

**`LinearLayout()`** 构造函数建一个新的 [`LinearLayout`](../linear-layout.md)：把子视图排成一行或一列的容器。

## 语法

```
new LinearLayout()
```

### 参数

无。传了参数也不用。

### 返回值

一个新的 `LinearLayout`，是自由的：不属于任何页面，没有子视图。

- [`orientation`](orientation.md) 是 `'horizontal'`：排成一行。
- [`gravity`](gravity.md) 是 `['start', 'top']`：子视图整体靠起始一边、靠上。
- 没有背景，透明。
- 它自己在父视图里怎么摆看它的 [`layout`](../view/layout.md)。

### 异常

不用 `new`、直接调 `LinearLayout()` 抛 `TypeError`。

## 示例

```js
const column = new LinearLayout();
column.orientation = 'vertical';
column.paddingTop = 16;
column.paddingStart = 16;
column.paddingEnd = 16;
const title = new TextView();
const body = new TextView();
title.text = '标题';
body.text = '正文';
column.addView(title);
column.addView(body);
console.log(column.activity, column.children.length);
```

**结果**：控制台输出 `null 2`。`column` 放进页面后，「标题」在上、「正文」在下，四周留 16 dp（底边没写，是 0）。

```js
class Row extends LinearLayout {
  /** @param {string} label */
  constructor(label) {
    super();
    const text = new TextView();
    text.text = label;
    this.addView(text);
  }
}
const row = new Row('设置');
console.log(row instanceof LinearLayout, row.children.length);
```

**结果**：控制台输出 `true 1`。JS 的类可以继承 `LinearLayout`，把一组视图包成一个自己的类。

## 对应的 Android API

`LinearLayout(Context)`。Java 建视图要传页面；这里 `new` 不收参数，放进哪个页面的树才属于哪个页面，见[原生类](../native-classes.md#视图建出来是自由的)。

## 参见

- [`LinearLayout`](../linear-layout.md)：全部成员
- [`ViewGroup`：`addView()`](../view-group/addview.md)：加子视图
- [用布局容器排版](../../guides/layouts.md)
