---
type: reference
native: android.content.ComponentCallbacks2
status: partial
---

# `TrimMemoryEvent`

**`TrimMemoryEvent`** 是 `application` 上 [`trimmemory`](application/trimmemory-event.md) 事件的事件对象：系统要 App 释放内存。它带着内存有多紧 [`level`](trim-memory-event/level.md)。

**继承关系**：[`Event`](../../api/event.md) → `TrimMemoryEvent`

## 构造函数

[`TrimMemoryEvent()`](trim-memory-event/constructor.md)

自己建一个事件对象，用 `dispatchEvent()` 派发，在测试里模拟一次内存告警。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| [`level`](trim-memory-event/level.md) <small>只读</small> | 内存有多紧，一个字符串 |

属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它，要直接读。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`Application`](application.md) | [`trimmemory`](application/trimmemory-event.md) |

运行时派发的 `trimmemory` 不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。`target` 是 `application`。

## 示例

```js
application.addEventListener('trimmemory', (e) => {
  console.log(e instanceof TrimMemoryEvent, e.level);
});
```

**效果**：在电脑上执行 `adb shell am send-trim-memory com.example.shop RUNNING_LOW`，控制台输出 `true runningLow`。

## 对应的 Android API

`ComponentCallbacks2.onTrimMemory(int level)`。Java 里级别是回调的整数参数，这里是事件对象上的字符串 `level`。

## 参见

- [`trimmemory`](application/trimmemory-event.md)
- [处理页面和它的生命周期](../guides/activities.md)
