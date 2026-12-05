---
type: reference
native: "android.content.SharedPreferences.Editor#clear"
---

# `SharedPreferences`: `clear()` method

The **`clear()`** method deletes all the keys in the storage.

## Syntax

```
clear()
```

### Parameters

None.

### Return value

`undefined`.

- After it returns, [`keys()`](keys.md) is an empty array and [`get()`](get.md) returns `null` for any key.
- In the next turn, one [`change`](change-event.md) is dispatched with `key` being `null`, not one per key.
- What is deleted is everything in this storage, including keys written by other code in the app (for example, an npm package that uses the storage). To delete only part of it, pick the keys out with [`keys()`](keys.md) and [`remove()`](remove.md) them one by one.

## Examples

```js
const storage = application.storage;
storage.addEventListener('change', (e) => {
  console.log('Changed:', e.key);
});
storage.clear();
console.log(storage.keys().length);
```

**Result**: when the storage had keys, the console prints `0` first, then `Changed: null`. The event is dispatched only after the current stretch of code has finished.

## Corresponding Android API

`SharedPreferences.Editor.clear()` plus `apply()`. When everything is cleared, the `key` that `OnSharedPreferenceChangeListener` receives is `null` (from Android 11), and it is the same here.

## See also

- [`remove()`](remove.md): delete one key
- [`change`](change-event.md): the event after clearing
