---
type: reference
native: "android.widget.ScrollView#ScrollView"
---

# `ScrollView()` 构造函数

**`ScrollView()`** 构造函数创建一个新的 [`ScrollView`](../scroll-view.md)。

## 语法

```
new ScrollView()
```

### 参数

无。多给的参数被忽略。

### 返回值

一个自由的 `ScrollView`：

- 不属于任何页面，[`activity`](../view/activity.md) 是 `null`。
- 没有内容，[`contentView`](contentview.md) 是 `null`。
- 滚动位置 [`scrollY`](../view/scrolly.md) 是 0。
- 不带系统主题的样式：没有滚动条，属性都是各自成员页上写的默认值。

放进页面的树之后才显示出来。

## 说明

可以在 JS 里继承 `ScrollView`：`class MyScroll extends ScrollView {}`，`new MyScroll()` 得到的对象既是 `MyScroll` 也是 `ScrollView`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  for (let i = 1; i <= 50; i++) {
    const row = new TextView();
    row.text = '第 ' + i + ' 行';
    row.textSize = 20;
    column.addView(row);
  }
  scroller.contentView = column;
  e.activity.contentView = scroller;
});
```

**效果**：页面上是 50 行字，上下滑动能看到全部。

## 对应的 Android API

`new ScrollView(context)`。JS 不传 `context`：`ScrollView` 放进页面时才用那个页面建。建的时候不带系统主题的样式。

## 参见

- [`contentView`](contentview.md)
- [视图建出来是自由的](../native-classes.md#视图建出来是自由的)
