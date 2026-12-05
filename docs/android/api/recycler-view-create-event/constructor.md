---
type: reference
---

# `RecyclerViewCreateEvent()` 构造函数

**`RecyclerViewCreateEvent()`** 构造函数创建一个 [`RecyclerViewCreateEvent`](../recycler-view-create-event.md)。

## 语法

```
new RecyclerViewCreateEvent(type)
new RecyclerViewCreateEvent(type, { viewType, view, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。列表派发的是 `'createview'`。

**`options.viewType`**

可选，对应 [`viewType`](viewtype.md)。按 `String()` 转成字符串，`null` 得到 `''`。不给是 `''`。

**`options.view`**

可选，对应 [`view`](view.md) 的初始值。一个视图或者 `null`，不给是 `null`。这里只查它是不是视图，不查它有没有父视图。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

整个 options 是 `null` 或 `undefined` 时等于空对象。

### 返回值

新建的 `RecyclerViewCreateEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'RecyclerViewCreateEvent': 1 argument required, but only 0 present.`
- `options.view` 不是视图也不是 `null`：比如 `RecyclerViewCreateEvent: init.view must be null or a View, got "x"`。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new RecyclerViewCreateEvent('createview', { viewType: 'header' });
console.log(event.viewType, event.view, event.cancelable);
```

**结果**：控制台输出 `header null false`。

```js
const list = new RecyclerView();
list.addEventListener('createview', (e) => {
  e.view = new TextView();
});
const event = new RecyclerViewCreateEvent('createview', { viewType: 'default' });
list.dispatchEvent(event);
console.log(event.view instanceof TextView);
```

**结果**：控制台输出 `true`。自己派发的事件只执行监听器，写进去的视图不会成为列表的格子。

## 对应的 Android API

没有对应的系统 API。系统要新格子时，运行时把格子的种类放进事件对象。

## 参见

- [`RecyclerViewCreateEvent`](../recycler-view-create-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
