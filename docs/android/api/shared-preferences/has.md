---
type: reference
native: "android.content.SharedPreferences#contains"
---

# `SharedPreferences`：`has()` 方法

**`has()`** 方法判断存储里有没有一个键。

## 语法

```
has(key)
```

### 参数

**`key`**

键名，字符串。

### 返回值

布尔值。写过、还没删的键是 `true`，别的是 `false`。

存的值是 `false`、`0`、`''` 时也是 `true`：它只看有没有这个键，不看值。

### 异常

**`TypeError`**

`key` 不是字符串：`has: key must be a string`。

## 示例

```js
const storage = application.storage;
storage.set('onboarded', false);
console.log(storage.has('onboarded'), storage.has('neverWritten'));
```

**结果**：控制台输出 `true false`。

## 对应的 Android API

`SharedPreferences.contains(key)`。

## 参见

- [`get()`](get.md)：读出值；没有时是 `null`
- [`keys()`](keys.md)：所有的键
