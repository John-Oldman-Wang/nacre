---
type: reference
---

# `RecyclerViewItemDismissEvent()` 构造函数

**`RecyclerViewItemDismissEvent()`** 构造函数创建一个 [`RecyclerViewItemDismissEvent`](../recycler-view-item-dismiss-event.md)。

## 语法

```
new RecyclerViewItemDismissEvent(type, { direction })
new RecyclerViewItemDismissEvent(type, { view, id, direction, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。列表派发的是 `'itemdismiss'`。

**`options.view`**

可选，对应 [`view`](../recycler-view-item-event/view.md)。一个视图或者 `null`，不给是 `null`。

**`options.id`**

可选，对应 [`id`](../recycler-view-item-event/id.md)。原样保存，不转换、不检查。不给是 `null`。

**`options.direction`**

必填，对应 [`direction`](direction.md)。按 `String()` 转成字符串，必须是那六个方向名之一。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。要试监听器里的 `preventDefault()`，给 `true`。

### 返回值

新建的 `RecyclerViewItemDismissEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'RecyclerViewItemDismissEvent': 1 argument required, but only 0 present.`
- 没传 options、`options` 是 `null` 或缺少 `options.direction`：`Failed to construct 'RecyclerViewItemDismissEvent': init.direction is required`。
- `options.direction` 不是那六个方向名之一：比如 `RecyclerViewItemDismissEvent: init.direction has no value "diagonal"; expected one of: up / down / left / right / start / end`。
- `options.view` 不是视图也不是 `null`：比如 `RecyclerViewItemDismissEvent: init.view must be null or a View, got "x"`。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new RecyclerViewItemDismissEvent('itemdismiss', { id: 'a', direction: 'left', cancelable: true });
console.log(event.id, event.direction, event.cancelable, event instanceof RecyclerViewItemEvent);
```

**结果**：控制台输出 `a left true true`。

自己派发的 `itemdismiss` 只执行监听器，不会删 `items`。

## 对应的 Android API

没有对应的系统 API。一项被划走时，运行时把方向的名字放进事件对象。

## 参见

- [`RecyclerViewItemDismissEvent`](../recycler-view-item-dismiss-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
