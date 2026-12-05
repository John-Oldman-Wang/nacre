---
type: reference
---

# `ImeActionEvent()` 构造函数

**`ImeActionEvent()`** 构造函数创建一个 [`ImeActionEvent`](../ime-action-event.md)。

## 语法

```
new ImeActionEvent(type)
new ImeActionEvent(type, { action, cancelable })
```

### 参数

**`type`**

事件名，字符串。运行时派发的是 `'imeaction'`。

**`options.action`**

可选，对应 [`action`](action.md) 属性。按字符串转换（`String()`），`null` 得到空串。不检查是不是 [`imeAction`](../edit-text/imeaction.md) 的取值之一。不传是 `'unspecified'`。

**`options.cancelable`**

布尔值，可选，默认 `false`。

### 返回值

新建的 `ImeActionEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'ImeActionEvent': 1 argument required, but only 0 present.`
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new ImeActionEvent('imeaction', { action: 'done' });
console.log(event.action, event.cancelable);
```

**结果**：控制台输出 `done false`。

## 对应的 Android API

没有对应的 Java API。用户按下动作键时，运行时把系统报的动作放进事件对象。

## 参见

- [`ImeActionEvent`](../ime-action-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
