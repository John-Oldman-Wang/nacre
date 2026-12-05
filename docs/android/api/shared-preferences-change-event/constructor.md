---
type: reference
---

# `SharedPreferencesChangeEvent()` 构造函数

**`SharedPreferencesChangeEvent()`** 构造函数创建一个 [`SharedPreferencesChangeEvent`](../shared-preferences-change-event.md)。

## 语法

```
new SharedPreferencesChangeEvent(type)
new SharedPreferencesChangeEvent(type, { key, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。存储派发的是 `'change'`。

**`options.key`**

可选，对应 [`key`](key.md)。字符串或者 `null`：`null` 保持 `null`，别的值按 `String()` 转成字符串。不给是 `null`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

整个 options 是 `null` 或 `undefined` 时等于空对象。

### 返回值

新建的 `SharedPreferencesChangeEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'SharedPreferencesChangeEvent': 1 argument required, but only 0 present.`
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new SharedPreferencesChangeEvent('change', { key: 'theme' });
console.log(event.key, event.cancelable);
console.log(new SharedPreferencesChangeEvent('change').key);
```

**结果**：控制台输出 `theme false`，然后输出 `null`。

```js
const storage = application.storage;
storage.addEventListener('change', (e) => {
  console.log('收到:', e.key);
});
storage.dispatchEvent(new SharedPreferencesChangeEvent('change', { key: 'theme' }));
```

**结果**：控制台输出 `收到: theme`。自己派发的事件当场执行监听器，存储里的值不变。

## 对应的 Android API

没有对应的系统 API。存储里的值变了时，运行时把变了的键放进事件对象。

## 参见

- [`SharedPreferencesChangeEvent`](../shared-preferences-change-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
