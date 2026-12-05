---
type: reference
native: "android.content.SharedPreferences#getString"
---

# `SharedPreferences`: `get()` method

The **`get()`** method reads a key in the storage and returns the stored value.

## Syntax

```
get(key)
```

### Parameters

**`key`**

The key name, a string.

### Return value

The stored value: a string, number, boolean, array or plain object, of the same type as when it was stored.

- Returns `null` if there is no such key; it does not throw.
- Storing `false`, `0` or `''` reads back `false`, `0` or `''`, not `null`.
- A returned array or object is a fresh copy every time. Changing it does not change the stored value; call [`set()`](set.md) again to save it.

### Exceptions

**`TypeError`**

`key` is not a string: `get: key must be a string`.

## Examples

```js
const storage = application.storage;
storage.set('n', '42');
console.log(storage.get('n'), storage.get('neverWritten'));
```

**Result**: the console prints `42 null`. The first is the string `'42'`.

```js
const storage = application.storage;
storage.set('profile', { name: 'Sam', tags: ['new user'] });

const profile = /** @type {{ name: string }} */ (storage.get('profile'));
profile.name = 'Changed';
console.log(/** @type {{ name: string }} */ (storage.get('profile')).name);
```

**Result**: the console prints `Sam`. Changing the object you read does not affect the stored value.

To use a default when the key does not exist, write `storage.get('theme') ?? 'auto'`.

## Corresponding Android API

`SharedPreferences.getString(key, null)`. The value is stored as JSON text, and here it is parsed back to its original type, so you do not pick `getInt` or `getBoolean` by type. There is no default-value parameter; it returns `null` when there is none.

## See also

- [`set()`](set.md): writing
- [`has()`](has.md): only checks whether it exists
- [Which values can be stored](../shared-preferences.md#which-values-can-be-stored)
