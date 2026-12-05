---
type: reference
native: "android.content.SharedPreferences.Editor#clear"
---

# `SharedPreferences`：`clear()` 方法

**`clear()`** 方法删除存储里所有的键。

## 语法

```
clear()
```

### 参数

没有。

### 返回值

`undefined`。

- 返回之后 [`keys()`](keys.md) 是空数组，[`get()`](get.md) 对任何键都返回 `null`。
- 下一轮派发一次 [`change`](change-event.md)，`key` 是 `null`，不是每个键派发一次。
- 删掉的是这个存储里的全部内容，包括 App 里别的代码（比如用到存储的 npm 包）写的键。只想删自己的一部分，用 [`keys()`](keys.md) 挑出来再一个个 [`remove()`](remove.md)。

## 示例

```js
const storage = application.storage;
storage.addEventListener('change', (e) => {
  console.log('变了:', e.key);
});
storage.clear();
console.log(storage.keys().length);
```

**结果**：存储里原来有键时，控制台先输出 `0`，然后输出 `变了: null`。事件在当前这段代码执行完之后才派发。

## 对应的 Android API

`SharedPreferences.Editor.clear()` 加 `apply()`。清空时 `OnSharedPreferenceChangeListener` 收到的 `key` 是 `null`（Android 11 起），这里一样。

## 参见

- [`remove()`](remove.md)：删除一个键
- [`change`](change-event.md)：清空之后的事件
