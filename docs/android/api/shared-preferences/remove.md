---
type: reference
native: "android.content.SharedPreferences.Editor#remove"
---

# `SharedPreferences`：`remove()` 方法

**`remove()`** 方法删除存储里的一个键。

## 语法

```
remove(key)
```

### 参数

**`key`**

键名，字符串。

### 返回值

`undefined`。

- 返回之后 [`get()`](get.md) 读到 `null`，[`has()`](has.md) 是 `false`。
- 删一个没有的键什么都不做，不抛异常，也不派发 [`change`](change-event.md)。
- 删了一个有的键时，下一轮派发 `change`，`key` 是这个键。

`set(key, null)` 和 `remove(key)` 一样。

### 异常

**`TypeError`**

`key` 不是字符串：`remove: key must be a string`。

## 示例

```js
const storage = application.storage;
storage.set('draft', '写到一半的内容');
storage.remove('draft');
console.log(storage.get('draft'), storage.has('draft'));
```

**结果**：控制台输出 `null false`。

## 对应的 Android API

`SharedPreferences.Editor.remove(key)` 加 `apply()`。

## 参见

- [`set()`](set.md)：值是 `null` 时也是删除
- [`clear()`](clear.md)：删除所有的键
