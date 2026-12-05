---
type: reference
native: "android.content.SharedPreferences.Editor#putString"
---

# `SharedPreferences`：`set()` 方法

**`set()`** 方法写存储里的一个键。值是 `null` 时删除这个键。

## 语法

```
set(key, value)
```

### 参数

**`key`**

键名，字符串。

**`value`**

要存的值：字符串、有限的数、布尔、数组或普通对象，数组和对象里面也只能是这几种。完整的规则见[能存哪些值](../shared-preferences.md#能存哪些值)。

是 `null` 时删除这个键，和 [`remove()`](remove.md) 一样。

### 返回值

`undefined`。

- 返回时新值已经生效，紧接着 [`get()`](get.md) 就能读到。写进手机的存储由系统在后台完成。
- 存进去的是这一刻的值。之后再改传进去的那个对象，存着的值不变。
- 写进去的值和原来的不一样时，下一轮派发 [`change`](change-event.md)。写一个和原来一样的值不派发。

### 异常

抛异常时这个键原来的值不变。

**`TypeError`**

- `key` 不是字符串：`set: key must be a string`。
- `value` 是 `undefined`：`set: value is undefined; pass null to remove the key`。

**`DOMException`**

`name` 是 `'DataCloneError'`：`value` 里有不能存的值。信息的开头是出问题的位置，`set("键名")` 后面接着对象的属性名（`.self`）或数组的下标（`[1]`）。键名是 `prefs` 时：

| 存了什么 | 信息 |
| --- | --- |
| `NaN`、`Infinity` | `set("prefs"): NaN and Infinity cannot be stored` |
| 函数 | `set("prefs"): function cannot be stored; only strings, finite numbers, booleans, arrays and plain objects of those` |
| Symbol、BigInt | 同上，`function` 换成 `symbol`、`bigint` |
| `Date`、`Map`、自己的类的实例、视图 | `set("prefs"): only plain objects can be stored, got Date`，`got` 后面是它的类名 |
| 数组里的 `null`，比如 `[1, null]` | `set("prefs")[1]: null cannot be stored; only strings, finite numbers, booleans, arrays and plain objects of those` |
| 数组里的 `undefined` | `set("prefs")[1]: undefined cannot be stored; only …`，后半句同上 |
| 含不成对的代理项的字符串，比如 `'a\ud800'` | `set("prefs"): strings with an unpaired surrogate cannot be stored` |
| 自己引用自己的对象，比如 `o.self = o` | `set("prefs").self: circular structures cannot be stored` |

对象里值是 `undefined` 的属性不报错，当作没写：存 `{ a: undefined, b: 1 }` 读回 `{ b: 1 }`。

## 示例

```js
const storage = application.storage;
storage.set('settings', { fontSize: 16, darkMode: false, recent: ['a', 'b'] });
const settings = storage.get('settings');
console.log(JSON.stringify(settings));
```

**结果**：控制台输出 `{"fontSize":16,"darkMode":false,"recent":["a","b"]}`。

```js
const storage = application.storage;
storage.set('lastSync', 'keep');
try {
  // @ts-expect-error Date is not a value that can be stored
  storage.set('lastSync', new Date());
} catch (err) {
  console.log(err.name, storage.get('lastSync'));
}
```

**结果**：控制台输出 `DataCloneError keep`。存不了的值当场抛错，原来的值还在。时间要存成数：`storage.set('lastSync', Date.now())`。

## 对应的 Android API

`SharedPreferences.Editor.putString(key, json)` 加 `apply()`。值先编成 JSON 文本再存，所以不用按类型选 `putInt`、`putBoolean`，也不用自己拿 `Editor`、调 `apply()`。`null` 对应 `Editor.remove(key)`。

## 参见

- [`get()`](get.md)：读出来
- [`remove()`](remove.md)：删除
- [`change`](change-event.md)：值变了之后的事件
- [能存哪些值](../shared-preferences.md#能存哪些值)
