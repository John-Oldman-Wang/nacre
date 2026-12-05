---
type: reference
native: "android.content.SharedPreferences.OnSharedPreferenceChangeListener#onSharedPreferenceChanged"
---

# `SharedPreferences`：`change` 事件

**`change`** 事件在存储里一个键被写入或删除之后派发，清空之后也派发。

## 语法

```
application.storage.addEventListener('change', (event) => { })
```

## 事件对象

[`SharedPreferencesChangeEvent`](../shared-preferences-change-event.md)。

- [`key`](../shared-preferences-change-event/key.md)：变了的那个键；[`clear()`](clear.md) 清空时是 `null`。
- 不带新值和旧值。要新值，在监听器里用 [`get()`](get.md) 读。
- 不能取消：`cancelable` 是 `false`。`target` 是 `application.storage`。

## 什么时候派发

- [`set()`](set.md) 写了一个和原来不一样的值之后。写一个和原来一样的值不派发。
- [`remove()`](remove.md) 删了一个有的键之后。删一个没有的键不派发。
- [`clear()`](clear.md) 之后，派发一次，`key` 是 `null`。
- **不在 `set()` 里当场派发**，而是在当前这段代码执行完之后的下一轮。`set()` 的下一行还收不到。
- **每次改动派发一次，不合并。** 同一个键先 `set()` 再 `remove()`，收到两次，`key` 都是这个键。
- 只有加了监听器之后的改动才会收到；之前的改动不补发。

## 示例

```js
const storage = application.storage;
/** @param {SharedPreferencesChangeEvent} e */
const onChange = (e) => {
  console.log('变了:', e.key, storage.get('theme'));
};
storage.addEventListener('change', onChange);

storage.set('theme', storage.get('theme') === 'dark' ? 'light' : 'dark');
console.log('set 已返回');
```

**结果**：先输出 `set 已返回`，然后输出 `变了: theme` 和新的主题。监听器在当前这段代码执行完之后才执行。

不再需要时用 `storage.removeEventListener('change', onChange)` 去掉，之后的改动不再调用它。

## 对应的 Android API

`SharedPreferences.OnSharedPreferenceChangeListener.onSharedPreferenceChanged(prefs, key)`，用 `registerOnSharedPreferenceChangeListener()` 注册。系统当场回调，这里推迟到下一轮派发；`key` 放在事件对象上。

## 参见

- [`SharedPreferencesChangeEvent`](../shared-preferences-change-event.md)：事件对象
- [存储变化时更新界面](../../guides/save-settings.md#存储变化时更新界面)
