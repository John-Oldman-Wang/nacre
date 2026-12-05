---
type: reference
native: "android.content.SharedPreferences.OnSharedPreferenceChangeListener#onSharedPreferenceChanged"
---

# `SharedPreferencesChangeEvent`: `key` property

The **`key`** property is the key that changed in the storage.

## Value

A string, or `null`.

- Read-only. Assigning to it throws a `TypeError`.
- For an event dispatched after [`set()`](../shared-preferences/set.md) or [`remove()`](../shared-preferences/remove.md), it is the key that was written or deleted.
- For an event dispatched after [`clear()`](../shared-preferences/clear.md), it is `null`.
- When created with [`new`](constructor.md) and not given, it is `null`.

## Examples

```js
const storage = application.storage;
storage.addEventListener('change', (e) => {
  console.log(e.key === null ? 'Cleared' : 'Changed ' + e.key);
});
storage.set('lastTab', storage.get('lastTab') === 'home' ? 'me' : 'home');
```

**Result**: the console prints `Changed lastTab`.

## Corresponding Android API

The `key` parameter of `OnSharedPreferenceChangeListener.onSharedPreferenceChanged(prefs, key)`. When everything is cleared, the system gives `null` (from Android 11), and it is the same here.

## See also

- [`SharedPreferencesChangeEvent`](../shared-preferences-change-event.md)
- [`change`](../shared-preferences/change-event.md)
