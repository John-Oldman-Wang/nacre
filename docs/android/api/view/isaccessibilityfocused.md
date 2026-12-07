---
type: reference
native: "android.view.View#isAccessibilityFocused"
---

# `View`：`isAccessibilityFocused` 属性

**`isAccessibilityFocused`** 只读属性表示读屏（TalkBack）的焦点现在在不在这个视图上。读屏的焦点是读屏正在念的那个视图，屏幕上画一圈框标出来；它和输入的焦点（[`isFocused`](isfocused.md)）是两回事。

## 值

布尔值，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 视图自由时是 `null`。从页面上拿下来之后也是 `null`。
- 在页面上时：读屏的焦点在它上面是 `true`，不在是 `false`。读屏没开时一直是 `false`。
- 用 [`performAccessibilityAction('accessibilityFocus')`](performaccessibilityaction.md) 把焦点移过来、返回 `true` 之后马上读，是 `true`；`'clearAccessibilityFocus'` 之后马上读，是 `false`。这两条在 Pixel 6（Android 17）开着读屏时验过。
- 变了的时候派发 [`accessibilityfocus`](accessibilityfocus-event.md) 和 [`accessibilityblur`](accessibilityblur-event.md)。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const title = new TextView();
  title.text = '订单已提交';
  console.log(title.isAccessibilityFocused);
  e.activity.contentView = title;
  console.log(title.isAccessibilityFocused);
});
```

**结果**：控制台先输出 `null`（还没放进页面），再输出 `false`（读屏还没停到它上面）。

## 对应的 Android API

`View.isAccessibilityFocused()`。

## 参见

- [`accessibilityfocus`](accessibilityfocus-event.md)、[`accessibilityblur`](accessibilityblur-event.md)：读屏的焦点来了、走了
- [`performAccessibilityAction()`](performaccessibilityaction.md)：用代码移动读屏的焦点
- [`isFocused`](isfocused.md)：输入的焦点
