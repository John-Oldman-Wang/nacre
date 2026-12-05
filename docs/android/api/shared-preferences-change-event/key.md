---
type: reference
native: "android.content.SharedPreferences.OnSharedPreferenceChangeListener#onSharedPreferenceChanged"
---

# `SharedPreferencesChangeEvent`：`key` 属性

**`key`** 属性是存储里变了的那个键。

## 值

字符串，或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- [`set()`](../shared-preferences/set.md)、[`remove()`](../shared-preferences/remove.md) 之后派发的事件，它是被写入或删除的那个键。
- [`clear()`](../shared-preferences/clear.md) 之后派发的事件，它是 `null`。
- 用 [`new`](constructor.md) 创建时没给，是 `null`。

## 示例

```js
const storage = application.storage;
storage.addEventListener('change', (e) => {
  console.log(e.key === null ? '清空了' : '改了 ' + e.key);
});
storage.set('lastTab', storage.get('lastTab') === 'home' ? 'me' : 'home');
```

**结果**：控制台输出 `改了 lastTab`。

## 对应的 Android API

`OnSharedPreferenceChangeListener.onSharedPreferenceChanged(prefs, key)` 的参数 `key`。清空时系统给 `null`（Android 11 起），这里一样。

## 参见

- [`SharedPreferencesChangeEvent`](../shared-preferences-change-event.md)
- [`change`](../shared-preferences/change-event.md)
