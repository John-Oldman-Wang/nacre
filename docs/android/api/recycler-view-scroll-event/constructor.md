---
type: reference
---

# `RecyclerViewScrollEvent()` 构造函数

**`RecyclerViewScrollEvent()`** 构造函数创建一个 [`RecyclerViewScrollEvent`](../recycler-view-scroll-event.md)。

## 语法

```
new RecyclerViewScrollEvent(type)
new RecyclerViewScrollEvent(type, { dx, dy, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。列表派发的是 `'scroll'`。

**`options.dx`**

可选，对应 [`dx`](dx.md)。按 `Number()` 转换，可以是小数。不给是 `0`。

**`options.dy`**

可选，对应 [`dy`](dy.md)。按 `Number()` 转换，可以是小数。不给是 `0`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

整个 options 是 `null` 或 `undefined` 时等于空对象。

### 返回值

新建的 `RecyclerViewScrollEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'RecyclerViewScrollEvent': 1 argument required, but only 0 present.`
- `options.dx` 或 `options.dy` 不是有限的数：比如 `RecyclerViewScrollEvent: init.dx must be a finite number, got "x"`。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new RecyclerViewScrollEvent('scroll', { dx: 1, dy: 2.5 });
console.log(event.dx, event.dy);
```

**结果**：控制台输出 `1 2.5`。

## 对应的 Android API

没有对应的系统 API。列表滚动时，运行时把系统给的距离换成 dp 放进事件对象。

## 参见

- [`RecyclerViewScrollEvent`](../recycler-view-scroll-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
