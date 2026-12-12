---
type: reference
---

# `AccessibilityActionEvent()` 构造函数

**`AccessibilityActionEvent()`** 构造函数创建一个 [`AccessibilityActionEvent`](../accessibility-action-event.md)。

## 语法

```
new AccessibilityActionEvent(type, { action, arguments, cancelable })
new AccessibilityActionEvent(type, { custom, cancelable })
```

### 参数

**`type`**

事件名，字符串。运行时派发的是 `'accessibilityaction'`。

**`options.action`**

对应 [`action`](action.md) 属性。按字符串转换（`String()`）。不检查是不是标准操作的名字之一。

**`options.custom`**

对应 [`custom`](custom.md) 属性。按字符串转换（`String()`）。

`action` 和 `custom` 必须给一个，只能给一个；值是 `null` 或 `undefined` 当成没给。

**`options.arguments`**

对应 [`arguments`](arguments.md) 属性：一个对象或者 `null`，可选，默认 `null`。存进去的是一份冻结的副本（只复制一层），之后改原来的对象不影响它。不检查里面的成员和 `action` 对不对得上。

**`options.cancelable`**

布尔值，可选，默认 `false`。

### 返回值

新建的 `AccessibilityActionEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'AccessibilityActionEvent': 1 argument required, but only 0 present.`
- 没传 `options`，或者 `action` 和 `custom` 都没给：`Failed to construct 'AccessibilityActionEvent': init.action or init.custom is required`
- 两个都给了：`Failed to construct 'AccessibilityActionEvent': give either init.action or init.custom, not both`
- `arguments` 不是对象，也不是 `null`：`AccessibilityActionEvent: init.arguments must be an object or null, got 5`
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new AccessibilityActionEvent('accessibilityaction', { action: 'click', cancelable: true });
console.log(event.action, event.custom, event.cancelable);
```

**结果**：控制台输出 `click null true`。

```js
const event = new AccessibilityActionEvent('accessibilityaction', { action: 'setProgress', arguments: { value: 6 } });
console.log(event.arguments?.value, Object.isFrozen(event.arguments));
```

**结果**：控制台输出 `6 true`。

## 对应的 Android API

没有对应的 Java API。系统要视图做一个操作时，运行时把操作的名字和参数放进事件对象。

## 参见

- [`AccessibilityActionEvent`](../accessibility-action-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md)：把自己建的事件派发出去
