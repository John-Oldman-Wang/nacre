---
type: reference
native: "android.view.View#performClick"
---

# `View`：`performClick()` 方法

**`performClick()`** 方法用代码点一下视图：派发 [`click`](click-event.md) 事件，和用户点了一样。

## 语法

```
performClick()
```

### 参数

无。

### 返回值

布尔值：视图上有 `click` 监听器时是 `true`，没有时是 `false`。

### 异常

**`DOMException`**

视图自由时调用，抛 `InvalidStateError`：`Failed to execute 'performClick': the view is not attached to an activity`。

## 说明

- `click` 事件不在调用的当场派发：`performClick()` 返回、当前的代码执行完之后，监听器才执行。
- 不派发 [`touchstart`](touchstart-event.md)、[`touchend`](touchend-event.md) 这些触摸事件。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const button = new TextView();
  button.text = '刷新';
  button.addEventListener('click', () => console.log('刷新了'));
  e.activity.contentView = button;
  console.log(button.performClick());
  console.log('调用完了');
});
```

**结果**：控制台依次输出 `true`、`调用完了`、`刷新了`。

## 对应的 Android API

`View.performClick()`。

## 参见

- [`click` 事件](click-event.md)
- [`performLongClick()`](performlongclick.md)
- [响应触摸和手势](../../guides/touch.md#用代码触发点击)
