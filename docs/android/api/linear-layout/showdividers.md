---
type: reference
native: "android.widget.LinearLayout#setShowDividers"
---

# `LinearLayout`：`showDividers` 属性

**`showDividers`** 属性决定 `LinearLayout` 在哪些位置画分隔线：最前面、子视图之间、最后面。

## 值

一个字符串数组，元素是下面的名字。空数组是哪里都不画。

| 名字 | 位置 |
| --- | --- |
| `'beginning'` | 第一个子视图前面 |
| `'middle'` | 每两个子视图之间 |
| `'end'` | 最后一个子视图后面 |

- 可读：是。读回的是写进去的数组的冻结副本，顺序和写的一样。
- 可写：是。视图自由时就能写，放进页面之后生效。
- 默认值：`[]`。
- 元素照 `String()` 转。

写错时（这一次赋值整个不生效，值不变）：

- 有一个不认识的名字，输出一条警告：`[Nacre] showDividers has no value "side"; expected one of: beginning / middle / end, ignored`。
- 不是数组（比如只写 `'middle'`）抛 `TypeError`：`showDividers: expected an array of names, got "middle"`。

`LinearLayout` 建出来不带分隔线的图形，这一项只决定位置，分隔线本身画什么要有图形才看得见。所以写了之后屏幕上看不出变化。**未在真机验证。**

要在子视图之间画分隔线，在它们之间加一个细的视图，见下面的第二个示例。

## 示例

```js
const menu = new LinearLayout();
menu.orientation = 'vertical';
menu.showDividers = ['middle', 'end'];
console.log(menu.showDividers.join(','));
```

**结果**：控制台输出 `middle,end`。

```js
const menu = new LinearLayout();
menu.orientation = 'vertical';
['新建', '打开', '删除'].forEach((label, i) => {
  if (i > 0) {
    const line = new View();
    line.layout = { width: 'matchParent', height: 1, margin: { start: 16 } };
    line.background = new ColorDrawable('#e0e0e0');
    menu.addView(line);
  }
  const item = new TextView();
  item.text = label;
  item.paddingTop = 12;
  item.paddingBottom = 12;
  item.paddingStart = 16;
  menu.addView(item);
});
console.log(menu.children.length);
```

**效果**：控制台输出 `5`：三项加上两条线。`menu` 放进页面后，三项之间各有一条 1 dp 高的浅灰线，左边空出 16 dp。屏幕上的样子**未在真机验证**。

## 对应的 Android API

`LinearLayout.setShowDividers(int)` 和 `getShowDividers()`。Java 的位掩码 `SHOW_DIVIDER_MIDDLE | SHOW_DIVIDER_END` 在这里写成数组 `['middle', 'end']`，`SHOW_DIVIDER_NONE` 是空数组。

## 参见

- [`dividerPadding`](dividerpadding.md)：分隔线两头留多少
- [`ColorDrawable`](../color-drawable.md)：纯色的背景
