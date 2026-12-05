---
type: reference
native: "android.content.SharedPreferences#getString"
---

# `SharedPreferences`：`get()` 方法

**`get()`** 方法读存储里的一个键，返回存进去的值。

## 语法

```
get(key)
```

### 参数

**`key`**

键名，字符串。

### 返回值

存进去的值：字符串、数、布尔、数组或普通对象，类型和存进去时一样。

- 没有这个键时返回 `null`，不抛异常。
- 存 `false`、`0`、`''` 读回来就是 `false`、`0`、`''`，不是 `null`。
- 返回的数组和对象每次都是一份新的副本。改它不会改变存着的值，要再调一次 [`set()`](set.md) 才会保存。

### 异常

**`TypeError`**

`key` 不是字符串：`get: key must be a string`。

## 示例

```js
const storage = application.storage;
storage.set('n', '42');
console.log(storage.get('n'), storage.get('neverWritten'));
```

**结果**：控制台输出 `42 null`。前一个是字符串 `'42'`。

```js
const storage = application.storage;
storage.set('profile', { name: '小王', tags: ['新用户'] });

const profile = /** @type {{ name: string }} */ (storage.get('profile'));
profile.name = '改了';
console.log(/** @type {{ name: string }} */ (storage.get('profile')).name);
```

**结果**：控制台输出 `小王`。改读到的对象不影响存着的值。

没有这个键时用一个默认值，写成 `storage.get('theme') ?? 'auto'`。

## 对应的 Android API

`SharedPreferences.getString(key, null)`。值存的是 JSON 文本，这里把它解析回原来的类型，所以不用按类型选 `getInt`、`getBoolean`。没有默认值参数，没有时返回 `null`。

## 参见

- [`set()`](set.md)：写入
- [`has()`](has.md)：只判断有没有
- [能存哪些值](../shared-preferences.md#能存哪些值)
