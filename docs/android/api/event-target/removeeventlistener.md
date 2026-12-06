---
type: reference
native: EventTarget.removeEventListener
---

# `EventTarget`：`removeEventListener()` 方法

**`removeEventListener()`** 方法移除用 [`addEventListener()`](addeventlistener.md) 注册的监听器。

## 语法

```
removeEventListener(type, callback)
```

### 参数

**`type`**

事件名，要和注册时相同。

**`callback`**

要和注册时是同一个函数。

### 返回值

无（`undefined`）。

### 异常

无。没注册过的函数不报错，什么都不做。

## 说明

- 运行时自己移除监听器（比如用 `once` 注册的监听器触发之后）不经过这个方法。子类覆写了 `removeEventListener()`，或者在一个对象上换了 `removeEventListener`，只有 JS 里写的 `removeEventListener()` 调用走覆写的那个。这一条和浏览器一致。

## 示例

```js
const onTrimMemory = () => {
  console.log('系统要 App 释放内存');
};
application.addEventListener('trimmemory', onTrimMemory);
application.removeEventListener('trimmemory', onTrimMemory);
```

**效果**：之后系统要 App 释放内存时不输出。

## 对应的 Android API

对应 Java 里把监听器设回 `null`（比如 `setOnClickListener(null)`）和注销回调（`unregisterActivityLifecycleCallbacks()`）。

## 参见

- [`addEventListener()`](addeventlistener.md)
