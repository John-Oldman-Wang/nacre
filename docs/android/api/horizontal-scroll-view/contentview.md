---
type: reference
native: "android.widget.HorizontalScrollView#addView"
---

# `HorizontalScrollView`：`contentView` 属性

**`contentView`** 属性是 `HorizontalScrollView` 里面滚动的那一个视图。

## 值

一个视图，或者 `null`（没有内容）。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`null`。
- 写一个视图：它成为 `HorizontalScrollView` 的内容，它的 [`parent`](../view/parent.md) 变成这个 `HorizontalScrollView`。它原来在别的父视图里的，先从那里移出来。
- 原来的内容被换下来，它的 `parent` 变成 `null`。
- 写 `null`：把内容拿下来。
- 内容被 `addView()` 到了别的地方：`contentView` 变成 `null`。
- 写成和现在一样的视图：什么也不变。

### 写错时

- 不是视图：抛 `TypeError`：`Failed to set the 'contentView' property on 'HorizontalScrollView': the value is not of type 'View'.`
- 这个 `HorizontalScrollView` 自己，或者它的祖先：抛 `DOMException`，`name` 是 `HierarchyRequestError`：`Failed to set the 'contentView' property on 'HorizontalScrollView': the new content is this view or one of its ancestors`

抛了之后内容不变。

## 示例

```js
const strip = new HorizontalScrollView();
const row = new LinearLayout();
strip.contentView = row;
console.log(row.parent === strip);
strip.contentView = null;
console.log(row.parent);
```

**结果**：控制台先输出 `true`，再输出 `null`。

## 对应的 Android API

Java 用 `addView(child)` 放内容、`removeAllViews()` 拿掉、`getChildAt(0)` 读。JS 合成一个可读写的属性。Java 里放第二个子视图会抛异常；JS 里写新的内容会把旧的换下来。

## 参见

- [`HorizontalScrollView`](../horizontal-scroll-view.md)
- [`ScrollView.contentView`](../scroll-view/contentview.md)
