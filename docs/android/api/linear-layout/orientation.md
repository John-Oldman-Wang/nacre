---
type: reference
native: "android.widget.LinearLayout#setOrientation"
---

# `LinearLayout`：`orientation` 属性

**`orientation`** 属性决定 `LinearLayout` 把子视图排成一行还是一列。

## 值

| 值 | 效果 |
| --- | --- |
| `'horizontal'` | 排成一行，按 [`children`](../view-group/children.md) 的顺序从起始一边排到结束一边。从左往右写的语言里是从左到右 |
| `'vertical'` | 排成一列，从上往下 |

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时就能写，放进页面之后生效。
- 默认值：`'horizontal'`。
- 写的值照 `String()` 转。

写错时：写了不认识的名字，控制台输出一条警告，值不变。视图自由时也当场检查。

```
[Nacre] orientation has no value "diagonal"; expected one of: horizontal / vertical, ignored
```

### 子视图的默认大小跟着它变

子视图的 [`layout`](../view/layout.md) 没写宽高时，用 `LinearLayout` 给的默认值，默认值看排列方向：

| `orientation` | 没写的宽 | 没写的高 |
| --- | --- | --- |
| `'horizontal'` | `'wrapContent'` | `'wrapContent'` |
| `'vertical'` | `'matchParent'` | `'wrapContent'` |

子视图已经在里面时改 `orientation`，没写过宽高的子视图换成新方向的默认值；写过的不变。

## 示例

```js
const form = new LinearLayout();
form.orientation = 'vertical';
const name = new TextView();
const email = new TextView();
name.text = '名字';
email.text = '邮箱';
form.addView(name);
form.addView(email);
console.log(form.orientation);
```

**效果**：控制台输出 `vertical`。`form` 放进页面后，两行字上下排，每行都和 `form` 一样宽，高是一行文字的高。

```js
const toolbar = new LinearLayout();
// @ts-expect-error 类型检查只收 'horizontal' 和 'vertical'
toolbar.orientation = 'row';
console.log(toolbar.orientation);
```

**结果**：控制台先输出一条警告 `[Nacre] orientation has no value "row"; expected one of: horizontal / vertical, ignored`，再输出 `horizontal`：值还是默认的。

## 对应的 Android API

`LinearLayout.setOrientation(int)` 和 `getOrientation()`。Java 的常量 `LinearLayout.HORIZONTAL`、`LinearLayout.VERTICAL` 在这里写成 `'horizontal'`、`'vertical'`。

## 参见

- [`gravity`](gravity.md)：子视图整体靠哪边
- [`View`：`layout`](../view/layout.md)：子视图的大小、权重、对齐
- [用布局容器排版](../../guides/layouts.md)
