---
type: reference
native: "android.view.View#performLongClick"
---

# `View`：`performLongClick()` 方法

**`performLongClick()`** 方法用代码长按一下视图：派发 [`longclick`](longclick-event.md) 事件，和用户长按了一样。

## 语法

```
performLongClick()
```

### 参数

无。

### 返回值

布尔值：视图上有 `longclick` 监听器时是 `true`，没有时是 `false`。

### 异常

**`DOMException`**

视图自由时调用，抛 `InvalidStateError`：`Failed to execute 'performLongClick': the view is not attached to an activity`。

## 说明

- 有 `longclick` 监听器时，之后派发一次 `longclick`。和别的原生事件一样，不在调用的当场派发，见[运行时怎么工作](../how-it-works.md#事件)。
- 不派发 [`click`](click-event.md)，也不派发触摸事件。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const photo = new TextView();
  photo.text = '照片';
  e.activity.contentView = photo;
  console.log(photo.performLongClick());
  photo.addEventListener('longclick', () => console.log('显示菜单'));
  console.log(photo.performLongClick());
});
```

**结果**：控制台先输出 `false`（还没有监听器）、`true`，之后输出一次 `显示菜单`。

## 对应的 Android API

`View.performLongClick()`。

## 参见

- [`longclick` 事件](longclick-event.md)
- [`performClick()`](performclick.md)
