---
type: reference
native: "android.widget.HorizontalScrollView#HorizontalScrollView"
---

# `HorizontalScrollView()` 构造函数

**`HorizontalScrollView()`** 构造函数创建一个新的 [`HorizontalScrollView`](../horizontal-scroll-view.md)。

## 语法

```
new HorizontalScrollView()
```

### 参数

无。多给的参数被忽略。

### 返回值

一个自由的 `HorizontalScrollView`：

- 不属于任何页面，[`activity`](../view/activity.md) 是 `null`。
- 没有内容，[`contentView`](contentview.md) 是 `null`。
- 滚动位置 [`scrollX`](../view/scrollx.md) 是 0。
- 不带系统主题的样式：没有滚动条，属性都是各自成员页上写的默认值。

放进页面的树之后才显示出来。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const strip = new HorizontalScrollView();
  const row = new LinearLayout();
  for (let i = 1; i <= 20; i++) {
    const tag = new TextView();
    tag.text = '标签 ' + i;
    tag.textSize = 18;
    tag.paddingStart = 12;
    tag.paddingEnd = 12;
    row.addView(tag);
  }
  strip.contentView = row;
  e.activity.contentView = strip;
});
```

**效果**：页面上是一排标签，左右滑动能看到全部。

## 对应的 Android API

`new HorizontalScrollView(context)`。JS 不传 `context`：`HorizontalScrollView` 放进页面时才用那个页面建。建的时候不带系统主题的样式。

## 参见

- [`contentView`](contentview.md)
- [视图建出来是自由的](../native-classes.md#视图建出来是自由的)
