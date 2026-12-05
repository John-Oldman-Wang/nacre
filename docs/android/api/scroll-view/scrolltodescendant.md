---
type: reference
native: "android.widget.ScrollView#scrollToDescendant"
---

# `ScrollView`：`scrollToDescendant()` 方法

**`scrollToDescendant()`** 方法让 `ScrollView` 滚到内容里的某个视图露出来。

## 语法

```
scrollToDescendant(child)
```

### 参数

**`child`**

要露出来的视图。必须在这个 `ScrollView` 的内容里：是内容本身，或者内容的子孙视图。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'scrollToDescendant': 1 argument required, but only 0 present.`
- `child` 不是视图：`Failed to execute 'scrollToDescendant' on 'ScrollView': parameter 1 is not of type 'View'.`

**`DOMException`**

`name` 是 `NotFoundError`：`child` 不在这个 `ScrollView` 的内容里，或者就是这个 `ScrollView` 自己。`Failed to execute 'scrollToDescendant' on 'ScrollView': the view is not a descendant of this view`

## 说明

- `ScrollView` 在页面上时：当场开始滚，滚到 `child` 露出来为止。
- 视图自由时不抛，`scrollY` 不变，先记下来：`ScrollView` 放进页面、排完版之后再滚过去。
- 记下来、还没滚的时候又写了 [`scrollY`](../view/scrolly.md)，记下的这一次取消，以写的 `scrollY` 为准。
- 记下来之后 `child` 被移出了内容，放进页面时不滚。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  /** @type {TextView | null} */
  let target = null;
  for (let i = 1; i <= 60; i++) {
    const row = new TextView();
    row.text = '第 ' + i + ' 行';
    row.textSize = 20;
    column.addView(row);
    if (i === 45) target = row;
  }
  scroller.contentView = column;
  if (target !== null) scroller.scrollToDescendant(target);
  e.activity.contentView = scroller;
});
```

**效果**：页面出现、排完版后，`ScrollView` 滚到第 45 行露出来的位置。

## 对应的 Android API

`ScrollView.scrollToDescendant(View)`。Java 里自由时没有这一步；JS 里自由时调用会先记下来，放进页面、排完版之后再滚。

## 参见

- [`smoothScrollTo()`](smoothscrollto.md)：滚到一个确定的位置
- [`scrollY`](../view/scrolly.md)
