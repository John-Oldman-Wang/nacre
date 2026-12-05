---
type: reference
native: "android.view.View#setPaddingRelative"
---

# `View`：`paddingTop` 属性

**`paddingTop`** 属性是视图上边的内边距，单位是 [dp](../units.md)：视图的内容（文字、图片、子视图）离视图顶边留出的距离。

## 值

数，可以是小数和负数。

- 可读：是。读回的是写进去的 dp 数，不是换成像素之后的数。
- 可写：是。视图自由时也能写。
- 默认值：`0`。所有视图都是，包括 `TextView`。
- 视图在页面上时，写进去当场生效，系统重新排版。
- 交给系统时按页面的密度换成整数像素：四舍五入，不是 0 的值至少 1 像素。用户改了系统的显示大小、密度变了时，运行时按新的密度重新设，读回的 dp 数不变。
- 内边距算在视图的大小里：一个没有子视图的 `LinearLayout` 放在竖排的 `LinearLayout` 里，排出来的高度正好是上下两个内边距的和。

### 写错时

- 值按 `Number()` 转换：`'8'` 得到 8，`null` 得到 0。
- 转换的结果不是有限的数（`NaN`、`Infinity`、`undefined`、`'abc'`）：抛 `TypeError`，比如 `paddingTop: expected a finite number, got NaN`。值不变。

## 示例

```js
const card = new LinearLayout();
card.orientation = 'vertical';
card.paddingTop = 12.5;
card.paddingStart = 16;
card.paddingEnd = 16;
card.paddingBottom = 12;
console.log(card.paddingTop);
```

**结果**：控制台输出 `12.5`。放进页面后，`card` 的子视图从离顶边 12.5 dp、离起始一边 16 dp 的地方开始排。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  activity.contentView = root;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
  });
});
```

**效果**：页面的内容默认铺满整个屏幕，包括状态栏底下。`root` 按系统栏的高度往里缩，子视图从状态栏下面开始排，不会排到导航条底下。见[避开系统栏和刘海](../../guides/window-insets.md)。

## 对应的 Android API

`View.setPaddingRelative(int start, int top, int end, int bottom)` 和 `getPaddingTop()`。Java 一次设四边、单位是像素；这里四边各是一个属性，单位是 dp，只写一边时另外三边不变。

## 参见

- [`paddingBottom`](paddingbottom.md)、[`paddingStart`](paddingstart.md)、[`paddingEnd`](paddingend.md)：另外三边
- [`layout`](layout.md)：外边距（视图和父视图、兄弟视图之间的距离）写在 `layout.margin`
- [单位](../units.md)：dp 和像素
