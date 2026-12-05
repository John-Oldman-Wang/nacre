---
type: reference
native: "android.widget.ScrollView#addView"
---

# `ScrollView`：`contentView` 属性

**`contentView`** 属性是 `ScrollView` 里面滚动的那一个视图。

## 值

一个视图，或者 `null`（没有内容）。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`null`。
- 写一个视图：它成为 `ScrollView` 的内容，它的 [`parent`](../view/parent.md) 变成这个 `ScrollView`。它原来在别的父视图里的，先从那里移出来。
- 原来的内容被换下来，它的 `parent` 变成 `null`。
- 写 `null`：把内容拿下来。
- 内容被 `addView()` 到了别的地方：`contentView` 变成 `null`。
- 写成和现在一样的视图：什么也不变。

### 写错时

- 不是视图：抛 `TypeError`：`Failed to set the 'contentView' property on 'ScrollView': the value is not of type 'View'.`
- 这个 `ScrollView` 自己，或者它的祖先：抛 `DOMException`，`name` 是 `HierarchyRequestError`：`Failed to set the 'contentView' property on 'ScrollView': the new content is this view or one of its ancestors`

抛了之后内容不变。

## 示例

```js
const scroller = new ScrollView();
const first = new LinearLayout();
const second = new LinearLayout();

scroller.contentView = first;
console.log(first.parent === scroller);

scroller.contentView = second;
console.log(first.parent === null, scroller.contentView === second);
```

**结果**：控制台先输出 `true`，再输出 `true true`。

## 对应的 Android API

Java 用 `addView(child)` 放内容、`removeAllViews()` 拿掉、`getChildAt(0)` 读。JS 合成一个可读写的属性。Java 里放第二个子视图会抛异常；JS 里写新的内容会把旧的换下来。

## 参见

- [`ScrollView`](../scroll-view.md)
- [`HorizontalScrollView.contentView`](../horizontal-scroll-view/contentview.md)
- [`Activity.contentView`](../activity/contentview.md)：页面的内容，写法相同
