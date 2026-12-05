---
type: reference
---

# `RecyclerViewItemEvent()` 构造函数

**`RecyclerViewItemEvent()`** 构造函数创建一个 [`RecyclerViewItemEvent`](../recycler-view-item-event.md)。

## 语法

```
new RecyclerViewItemEvent(type)
new RecyclerViewItemEvent(type, { view, id, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。列表派发的是 `'itemdragstart'`、`'itemdragend'`、`'itemswipestart'`、`'itemswipeend'`。

**`options.view`**

可选，对应 [`view`](view.md)。一个视图或者 `null`，不给是 `null`。

**`options.id`**

可选，对应 [`id`](id.md)。原样保存，不转换、不检查。不给是 `null`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

整个 options 是 `null` 或 `undefined` 时等于空对象。

### 返回值

新建的 `RecyclerViewItemEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'RecyclerViewItemEvent': 1 argument required, but only 0 present.`
- `options.view` 不是视图也不是 `null`：比如 `RecyclerViewItemEvent: init.view must be null or a View, got "x"`。
- 不带 `new`，当成函数调用。

## 示例

```js
const cell = new TextView();
const event = new RecyclerViewItemEvent('itemdragstart', { view: cell, id: 'a' });
console.log(event.view === cell, event.id, event.cancelable);
```

**结果**：控制台输出 `true a false`。

## 对应的 Android API

没有对应的系统 API。开始或结束拖动、划动时，运行时把格子和这一项的 id 放进事件对象。

## 参见

- [`RecyclerViewItemEvent`](../recycler-view-item-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
