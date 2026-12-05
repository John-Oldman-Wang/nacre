---
type: reference
native: "android.content.SharedPreferences.OnSharedPreferenceChangeListener#onSharedPreferenceChanged"
---

# `SharedPreferences`: `change` event

The **`change`** event is dispatched after a key in the storage is written or deleted, and also after it is cleared.

## Syntax

```
application.storage.addEventListener('change', (event) => { })
```

## Event object

[`SharedPreferencesChangeEvent`](../shared-preferences-change-event.md).

- [`key`](../shared-preferences-change-event/key.md): the key that changed; `null` when [`clear()`](clear.md) cleared everything.
- It carries neither the new value nor the old one. To get the new value, read it with [`get()`](get.md) in the listener.
- It cannot be canceled: `cancelable` is `false`. `target` is `application.storage`.

## When it is dispatched

- After [`set()`](set.md) writes a value different from the old one. Writing the same value as before does not dispatch.
- After [`remove()`](remove.md) deletes a key that exists. Deleting a key that does not exist does not dispatch.
- After [`clear()`](clear.md), once, with `key` being `null`.
- **It is not dispatched on the spot inside `set()`**, but in the next turn, after the current stretch of code has finished. The line right after `set()` does not receive it yet.
- **It is dispatched once per change, without merging.** If you `set()` and then `remove()` the same key, you receive two events, both with that key as `key`.
- Only changes made after the listener was added are received; earlier changes are not replayed.

## Examples

```js
const storage = application.storage;
/** @param {SharedPreferencesChangeEvent} e */
const onChange = (e) => {
  console.log('Changed:', e.key, storage.get('theme'));
};
storage.addEventListener('change', onChange);

storage.set('theme', storage.get('theme') === 'dark' ? 'light' : 'dark');
console.log('set has returned');
```

**Result**: it prints `set has returned` first, then `Changed: theme` and the new theme. The listener runs only after the current stretch of code has finished.

When you no longer need it, remove it with `storage.removeEventListener('change', onChange)`; later changes no longer call it.

## Corresponding Android API

`SharedPreferences.OnSharedPreferenceChangeListener.onSharedPreferenceChanged(prefs, key)`, registered with `registerOnSharedPreferenceChangeListener()`. The system calls back on the spot; here the dispatch is deferred to the next turn, and `key` is on the event object.

## See also

- [`SharedPreferencesChangeEvent`](../shared-preferences-change-event.md): the event object
- [Update the UI when storage changes](../../guides/save-settings.md#update-the-ui-when-storage-changes)
