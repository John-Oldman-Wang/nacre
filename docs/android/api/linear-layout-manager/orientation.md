---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#setOrientation"
---

# `LinearLayoutManager`：`orientation` 属性

**`orientation`** 属性表示项排成一列还是一行，也就是列表往哪个方向滚。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'vertical'` | 项从上往下排成一列，列表上下滚 |
| `'horizontal'` | 项一个接一个排成一行，列表左右滚 |

- 可读：是。
- 可写：是。随时能写，读回的是写进去的值。
- 默认值：`'vertical'`。
- 用着它的列表在页面上时，改了马上按新的方向重新排。
- 格子的宽高写在格子自己的 [`layout`](../view/layout.md) 上。横着排时，格子的宽写成 `'matchParent'` 就和列表一样宽，一屏只放得下一项。
- 横着排时，列表的 [`horizontalScrollRange`](../recycler-view/horizontalscrollrange.md) 大于 0、[`verticalScrollRange`](../recycler-view/verticalscrollrange.md) 是 0；竖着排时反过来。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，`orientation` 保持原来的值：

```
[Nacre] orientation has no value "diagonal"; expected one of: horizontal / vertical, ignored
```

## 示例

```js
const lm = new LinearLayoutManager();
const list = new RecyclerView();
list.layoutManager = lm;
lm.orientation = 'horizontal';
console.log(lm.orientation);
```

**结果**：控制台输出 `horizontal`。`list` 放进页面后，项排成一行，左右滚。

## 对应的 Android API

`LinearLayoutManager.setOrientation(int)` 和 `getOrientation()`。`RecyclerView.VERTICAL` 写成 `'vertical'`，`RecyclerView.HORIZONTAL` 写成 `'horizontal'`。

## 参见

- [`reverseLayout`](reverselayout.md)：从末尾往前排
- [枚举](../enums.md)：写错名字时为什么是警告
