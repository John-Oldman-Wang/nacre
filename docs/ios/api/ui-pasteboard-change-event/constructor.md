---
type: reference
native: UIPasteboardChangeEvent()
---

# `UIPasteboardChangeEvent()` 构造函数

**`UIPasteboardChangeEvent()`** 构造函数创建一个 `UIPasteboardChangeEvent`。

## 语法

```
new UIPasteboardChangeEvent(type)
new UIPasteboardChangeEvent(type, { typesAdded, typesRemoved, cancelable })
```

### 参数

**`type`**

事件名，字符串。

**`options.typesAdded`**

可选，对应 [`typesAdded`](typesadded.md) 属性。数组，或者别的能迭代的对象，转成数组后冻结。不传是空数组。

**`options.typesRemoved`**

可选，对应 [`typesRemoved`](typesremoved.md) 属性，规则和 `typesAdded` 一样。

**`options.cancelable`**

布尔值，可选，默认 `false`。

### 返回值

新建的 `UIPasteboardChangeEvent`。

### 异常

**`TypeError`**

- `typesAdded` 或 `typesRemoved` 不能迭代：`UIPasteboardChangeEvent: init.typesAdded must be an array, got …`。
- 没传事件名：`Failed to construct 'UIPasteboardChangeEvent': 1 argument required, but only 0 present.`
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new UIPasteboardChangeEvent('change', { typesAdded: ['a'], typesRemoved: ['b'] });
console.log(event.typesAdded, event.typesRemoved);
```

**结果**：控制台输出 `["a"] ["b"]`。

## 对应的 iOS API

没有对应的系统 API。系统的通知到来时，运行时把通知带的值放进事件对象。

## 参见

- [`UIPasteboardChangeEvent`](../ui-pasteboard-change-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md)：把自己建的事件派发出去
