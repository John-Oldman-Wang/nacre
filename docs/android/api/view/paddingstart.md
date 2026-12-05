---
type: reference
native: "android.view.View#setPaddingRelative"
---

# `View`：`paddingStart` 属性

**`paddingStart`** 属性是视图起始一边的内边距，单位是 [dp](../units.md)：视图的内容（文字、图片、子视图）离视图起始一边留出的距离。

## 值

数，可以是小数和负数。

- 可读：是。读回的是写进去的 dp 数，不是换成像素之后的数。
- 可写：是。视图自由时也能写。
- 默认值：`0`。所有视图都是，包括 `TextView`。
- 起始一边跟着书写方向：系统语言从左往右写时是左边，阿拉伯语、希伯来语这类从右往左写的语言里是右边。见[单位](../units.md#左右和起止)。
- 视图在页面上时，写进去当场生效，系统重新排版。
- 交给系统时按页面的密度换成整数像素：四舍五入，不是 0 的值至少 1 像素。用户改了系统的显示大小、密度变了时，运行时按新的密度重新设，读回的 dp 数不变。
- 内边距算在视图的大小里：一个没有子视图的 `LinearLayout` 放在竖排的 `LinearLayout` 里，排出来的高度正好是上下两个内边距的和。

### 写错时

- 值按 `Number()` 转换：`'8'` 得到 8，`null` 得到 0。
- 转换的结果不是有限的数（`NaN`、`Infinity`、`undefined`、`'abc'`）：抛 `TypeError`，比如 `paddingStart: expected a finite number, got NaN`。值不变。

## 示例

```js
const item = new TextView();
item.text = '设置';
item.paddingStart = 16;
item.paddingEnd = 16;
console.log(item.paddingStart);
```

**结果**：控制台输出 `16`。放进页面后，文字离 `item` 左右两边各 16 dp（从左往右写的语言里，起始一边是左边）。

```js
const indented = new LinearLayout();
// @ts-expect-error 类型检查要求写数
indented.paddingStart = '24';
console.log(indented.paddingStart);
```

**结果**：控制台输出 `24`：字符串按 `Number()` 转成数。

## 对应的 Android API

`View.setPaddingRelative(int start, int top, int end, int bottom)` 和 `getPaddingStart()`。Java 一次设四边、单位是像素；这里四边各是一个属性，单位是 dp，只写一边时另外三边不变。

## 参见

- [`paddingEnd`](paddingend.md)、[`paddingTop`](paddingtop.md)、[`paddingBottom`](paddingbottom.md)：另外三边
- [`layout`](layout.md)：外边距（视图和父视图、兄弟视图之间的距离）写在 `layout.margin`
- [单位](../units.md)：dp 和像素
