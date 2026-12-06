---
type: reference
---

# `RecyclerViewBindEvent()` 构造函数

**`RecyclerViewBindEvent()`** 构造函数创建一个 [`RecyclerViewBindEvent`](../recycler-view-bind-event.md)。

## 语法

```
new RecyclerViewBindEvent(type, { id })
new RecyclerViewBindEvent(type, { view, id, position, viewType, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。列表派发的是 `'bindview'`。

**`options.view`**

可选，对应 [`view`](view.md)。一个视图或者 `null`，不给是 `null`。

**`options.id`**

必填，对应 [`id`](id.md)。必须是字符串或整数。

**`options.position`**

可选，对应 [`position`](position.md)。按 `Number()` 转换，再向零取整。不给是 `0`。

**`options.viewType`**

可选，对应 [`viewType`](viewtype.md)。按 `String()` 转成字符串，`null` 得到 `''`。不给是 `''`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

### 返回值

新建的 `RecyclerViewBindEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'RecyclerViewBindEvent': 1 argument required, but only 0 present.`
- 没传 options、`options` 是 `null` 或缺少 `options.id`：`Failed to construct 'RecyclerViewBindEvent': init.id is required`。
- `options.id` 不是字符串也不是整数：比如 `RecyclerViewBindEvent: init.id: ids must be strings or integers, got {}`。
- `options.view` 不是视图也不是 `null`：比如 `RecyclerViewBindEvent: init.view must be null or a View, got "x"`。
- `options.position` 不是有限的数：比如 `RecyclerViewBindEvent: init.position must be a finite number, got "x"`。
- 不带 `new`，当成函数调用。

## 示例

```js
const cell = new TextView();
const event = new RecyclerViewBindEvent('bindview', { view: cell, id: 'a', position: 2.7, viewType: 'default' });
console.log(event.view === cell, event.id, event.position, event.viewType);
```

**结果**：控制台输出 `true a 2 default`。`position` 向零取整成了 2。

```js
const list = new RecyclerView();
list.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = 'item ' + String(e.id);
});
const cell = new TextView();
list.dispatchEvent(new RecyclerViewBindEvent('bindview', { view: cell, id: 7, position: 0, viewType: 'default' }));
console.log(cell.text);
```

**结果**：控制台输出 `item 7`。可以用这种写法单独试 `bindview` 的监听器。

## 对应的 Android API

没有对应的系统 API。系统要填格子时，运行时把格子、这一项的 id、下标和种类放进事件对象。

## 参见

- [`RecyclerViewBindEvent`](../recycler-view-bind-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
