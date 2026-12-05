---
type: reference
---

# `RecyclerViewItemMoveEvent()` 构造函数

**`RecyclerViewItemMoveEvent()`** 构造函数创建一个 [`RecyclerViewItemMoveEvent`](../recycler-view-item-move-event.md)。

## 语法

```
new RecyclerViewItemMoveEvent(type)
new RecyclerViewItemMoveEvent(type, { view, id, from, to, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。列表派发的是 `'itemmove'`。

**`options.view`**

可选，对应 [`view`](../recycler-view-item-event/view.md)。一个视图或者 `null`，不给是 `null`。

**`options.id`**

可选，对应 [`id`](../recycler-view-item-event/id.md)。原样保存，不转换、不检查。不给是 `null`。

**`options.from`**、**`options.to`**

可选，对应 [`from`](from.md)、[`to`](to.md)。按 `Number()` 转换，再向零取整。不给是 `0`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。要试监听器里的 `preventDefault()`，给 `true`。

整个 options 是 `null` 或 `undefined` 时等于空对象。

### 返回值

新建的 `RecyclerViewItemMoveEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'RecyclerViewItemMoveEvent': 1 argument required, but only 0 present.`
- `options.view` 不是视图也不是 `null`：比如 `RecyclerViewItemMoveEvent: init.view must be null or a View, got "x"`。
- `options.from` 或 `options.to` 不是有限的数：比如 `RecyclerViewItemMoveEvent: init.from must be a finite number, got "x"`。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new RecyclerViewItemMoveEvent('itemmove', { id: 'a', from: 1, to: 3, cancelable: true });
event.preventDefault();
console.log(event.id, event.from, event.to, event.defaultPrevented);
```

**结果**：控制台输出 `a 1 3 true`。

自己派发的 `itemmove` 只执行监听器，不会挪 `items`。

## 对应的 Android API

没有对应的系统 API。拖着的一项越过旁边那项时，运行时把两个下标放进事件对象。

## 参见

- [`RecyclerViewItemMoveEvent`](../recycler-view-item-move-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
