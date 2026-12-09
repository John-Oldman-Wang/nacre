---
type: reference
native: UIViewAnimatingEvent()
---

# `UIViewAnimatingEvent()` 构造函数

**`UIViewAnimatingEvent()`** 构造函数创建一个 `UIViewAnimatingEvent`。

## 语法

```
new UIViewAnimatingEvent(type, { position, cancelable })
```

### 参数

**`type`**

事件名，字符串。模拟 `finish` 时写 `'finish'`。

**`options.position`**

必填，对应 [`position`](position.md) 属性。`'end'`、`'start'`、`'current'` 之一，按字符串转（`String()`）后比较。

**`options.cancelable`**

布尔值，可选，默认 `false`。

### 返回值

新建的 `UIViewAnimatingEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'UIViewAnimatingEvent': 1 argument required, but only 0 present.`
- 没传 `position`：`Failed to construct 'UIViewAnimatingEvent': position is required`。
- `position` 不是三个名字之一：`UIViewAnimatingEvent: init.position has no value "middle"; expected one of: end, start, current`。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new UIViewAnimatingEvent('finish', { position: 'start' });
console.log(event.position);
```

**结果**：控制台输出 `start`。

## 对应的 iOS API

没有对应的系统 API。动画结束时，运行时把完成回调收到的位置放进事件对象。

## 参见

- [`UIViewAnimatingEvent`](../ui-view-animating-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md)：把自己建的事件派发出去
