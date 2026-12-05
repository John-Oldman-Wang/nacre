---
type: reference
---

# `BeforeInputEvent()` 构造函数

**`BeforeInputEvent()`** 构造函数创建一个 [`BeforeInputEvent`](../before-input-event.md)。

## 语法

```
new BeforeInputEvent(type)
new BeforeInputEvent(type, { start, end, data, isComposing, cancelable })
```

### 参数

**`type`**

事件名，字符串。运行时派发的是 `'beforeinput'`。

**`options.start`**

可选，对应 [`start`](start.md) 属性。按整数转换：`Number()` 之后去掉小数部分。不传是 `0`。

**`options.end`**

可选，对应 [`end`](end.md) 属性。转换同上。不传是 `0`。

**`options.data`**

可选，对应 [`data`](data.md) 属性。按字符串转换（`String()`），`null` 得到空串。不传是空串。

**`options.isComposing`**

可选，对应 [`isComposing`](iscomposing.md) 属性。按真假转换。不传是 `false`。

**`options.cancelable`**

布尔值，可选，默认 `false`。

### 返回值

新建的 `BeforeInputEvent`。

### 异常

**`TypeError`**

- `start` 或 `end` 转不成有限的数，比如 `BeforeInputEvent: init.start must be a finite number, got "abc"`。
- 没传事件名：`Failed to construct 'BeforeInputEvent': 1 argument required, but only 0 present.`
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new BeforeInputEvent('beforeinput', { start: 1, end: 3, data: 'x', cancelable: true });
console.log(event.start, event.end, event.data, event.isComposing, event.cancelable);
```

**结果**：控制台输出 `1 3 x false true`。

## 对应的 Android API

没有对应的 Java API。用户改内容之前，运行时把这次修改的范围和文字放进事件对象。

## 参见

- [`BeforeInputEvent`](../before-input-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
