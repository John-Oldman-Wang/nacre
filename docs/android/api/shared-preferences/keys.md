---
type: reference
native: "android.content.SharedPreferences#getAll"
---

# `SharedPreferences`：`keys()` 方法

**`keys()`** 方法返回存储里所有的键。

## 语法

```
keys()
```

### 参数

没有。

### 返回值

字符串的数组。

- 顺序不固定，不是写入的顺序。要按顺序用，自己排序。
- 每次调用返回一个新数组。改它不影响存储。
- 存储是空的时返回空数组。

## 示例

```js
const storage = application.storage;
for (const key of storage.keys()) {
  if (key.startsWith('cache.')) storage.remove(key);
}
console.log(storage.keys().filter((key) => key.startsWith('cache.')).length);
```

**结果**：控制台输出 `0`。所有以 `cache.` 开头的键都删掉了，别的键不动。

## 对应的 Android API

`SharedPreferences.getAll().keySet()`。这里只给键，要值再用 [`get()`](get.md) 读。

## 参见

- [`has()`](has.md)：判断一个键在不在
- [`clear()`](clear.md)：删除所有的键
