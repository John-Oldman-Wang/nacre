---
type: reference
native: "android.view.ViewGroup#getChildAt"
---

# `ViewGroup`：`children` 属性

**`children`** 只读属性是容器的全部子视图，按排列的顺序。

## 值

一个冻结的数组，元素是 [`View`](../view.md)。没有子视图时是空数组。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`；数组是冻结的，改它的元素也抛 `TypeError`。
- 顺序就是 [`addView()`](addview.md) 排出来的顺序。[`LinearLayout`](../linear-layout.md) 照这个顺序一个接一个摆；[`FrameLayout`](../frame-layout.md) 里后面的盖在前面的上面。
- 树记在 JS 里，视图自由时也读得到。
- 子视图没变时，每次读到的是同一个数组，可以用 `===` 判断有没有变过。加了、拿掉了、换了顺序之后，读到的是一个新数组；之前拿到的那个数组不跟着变。
- 读到的是加进去的那些 JS 对象本身。

没有专门通知它变化的事件：子视图只在 JS 调 `addView()`、[`removeView()`](removeview.md)、[`removeAllViews()`](removeallviews.md)，或者把子视图加到别处时才变。

## 示例

```js
const list = new LinearLayout();
list.orientation = 'vertical';
const first = new TextView();
const second = new TextView();
first.text = '一';
second.text = '二';
list.addView(first);
list.addView(second);
const before = list.children;
list.addView(second, { index: 0 });
console.log(before.length, before === list.children, list.children[0] === second);
```

**结果**：控制台输出 `2 false true`：换了顺序之后读到新的数组，`second` 排到了第一个。

```js
const row = new LinearLayout();
row.addView(new View());
row.addView(new View());
for (const child of row.children) {
  child.paddingStart = 8;
}
console.log(row.children.length);
```

**结果**：控制台输出 `2`。两个子视图的起始内边距都是 8 dp。

## 对应的 Android API

`ViewGroup.getChildCount()` 和 `getChildAt(int)`，合成一个数组：`getChildCount()` 写成 `children.length`，`getChildAt(i)` 写成 `children[i]`，`indexOfChild(view)` 写成 `children.indexOf(view)`。

## 参见

- [`addView()`](addview.md)、[`removeView()`](removeview.md)、[`removeAllViews()`](removeallviews.md)：改子视图
- [`View`：`parent`](../view/parent.md)：反过来，从子视图读父视图
- [原生类](../native-classes.md#树记在-js-里)：树记在 JS 里
