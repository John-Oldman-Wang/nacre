---
type: reference
---

# `RecyclerViewItemOffsetEvent()` 构造函数

**`RecyclerViewItemOffsetEvent()`** 构造函数创建一个 [`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md)。

## 语法

```
new RecyclerViewItemOffsetEvent(type)
new RecyclerViewItemOffsetEvent(type, { view, id, dx, dy, isActive, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。列表派发的是 `'itemdragmove'` 和 `'itemswipemove'`。

**`options.view`**

可选，对应 [`view`](../recycler-view-item-event/view.md)。一个视图或者 `null`，不给是 `null`。

**`options.id`**

可选，对应 [`id`](../recycler-view-item-event/id.md)。原样保存，不转换、不检查。不给是 `null`。

**`options.dx`**、**`options.dy`**

可选，对应 [`dx`](dx.md)、[`dy`](dy.md)。按 `Number()` 转换，可以是小数和负数。不给是 `0`。

**`options.isActive`**

可选，对应 [`isActive`](isactive.md)。按真假值转换。不给是 `false`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。要试监听器里的 `preventDefault()`，给 `true`。

整个 options 是 `null` 或 `undefined` 时等于空对象。

### 返回值

新建的 `RecyclerViewItemOffsetEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'RecyclerViewItemOffsetEvent': 1 argument required, but only 0 present.`
- `options.view` 不是视图也不是 `null`：比如 `RecyclerViewItemOffsetEvent: init.view must be null or a View, got "x"`。
- `options.dx` 或 `options.dy` 不是有限的数：比如 `RecyclerViewItemOffsetEvent: init.dx must be a finite number, got "x"`。
- 不带 `new`，当成函数调用。

## 示例

```js
const cell = new TextView();
const event = new RecyclerViewItemOffsetEvent('itemdragmove', { view: cell, id: 1, dx: 2, dy: -3.5, isActive: true });
console.log(event.id, event.dx, event.dy, event.isActive, event instanceof RecyclerViewItemEvent);
```

**结果**：控制台输出 `1 2 -3.5 true true`。

## 对应的 Android API

没有对应的系统 API。拖着、划着的每一帧，运行时把格子离原位的距离换成 dp 放进事件对象。

## 参见

- [`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
