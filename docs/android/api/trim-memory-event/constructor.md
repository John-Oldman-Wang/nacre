---
type: reference
---

# `TrimMemoryEvent()` 构造函数

**`TrimMemoryEvent()`** 构造函数创建一个 [`TrimMemoryEvent`](../trim-memory-event.md)。

`application` 派发的 `trimmemory` 由运行时创建。自己创建一个，派发到 `application` 上，`trimmemory` 的监听器就会被调用，系统那边什么都不发生。用来在测试里模拟一次内存告警。

## 语法

```
new TrimMemoryEvent(type, { level })
new TrimMemoryEvent(type, { level, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。模拟内存告警时写 `'trimmemory'`。

**`options.level`**

必填，对应 [`level`](level.md)。取值见 [`level`](level.md) 的表，按 `String()` 转成字符串。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

### 返回值

新建的 `TrimMemoryEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'TrimMemoryEvent': 1 argument required, but only 0 present.`
- 没传 options、`options` 是 `null` 或缺少 `options.level`：`Failed to construct 'TrimMemoryEvent': init.level is required`。
- `options.level` 不是那七个字符串之一：`TrimMemoryEvent: init.level has no value "bogus"; expected one of: runningModerate / runningLow / runningCritical / uiHidden / background / moderate / complete`。
- 不带 `new`，当成函数调用。

## 示例

```js
/** @type {Map<string, ArrayBuffer>} */
const cache = new Map();
cache.set('a', new ArrayBuffer(1024));

application.addEventListener('trimmemory', (e) => {
  if (e.level === 'runningLow' || e.level === 'runningCritical') cache.clear();
});

application.dispatchEvent(new TrimMemoryEvent('trimmemory', { level: 'runningLow' }));
console.log(cache.size);
```

**结果**：控制台输出 `0`。`dispatchEvent()` 当场调用监听器，缓存已经清空。

## 对应的 Android API

没有对应的系统 API。系统调 `ComponentCallbacks2.onTrimMemory(level)` 时，运行时创建这个事件对象。

## 参见

- [`TrimMemoryEvent`](../trim-memory-event.md)
- [`trimmemory`](../application/trimmemory-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
