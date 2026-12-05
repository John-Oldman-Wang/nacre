---
type: reference
native: "android.content.SharedPreferences.Editor#remove"
---

# `SharedPreferences`: `remove()` method

The **`remove()`** method deletes a key in the storage.

## Syntax

```
remove(key)
```

### Parameters

**`key`**

The key name, a string.

### Return value

`undefined`.

- After it returns, [`get()`](get.md) reads `null` and [`has()`](has.md) is `false`.
- Deleting a key that does not exist does nothing: it does not throw and does not dispatch [`change`](change-event.md).
- When a key that exists is deleted, `change` is dispatched in the next turn, with `key` being that key.

`set(key, null)` is the same as `remove(key)`.

### Exceptions

**`TypeError`**

`key` is not a string: `remove: key must be a string`.

## Examples

```js
const storage = application.storage;
storage.set('draft', 'Half-written text');
storage.remove('draft');
console.log(storage.get('draft'), storage.has('draft'));
```

**Result**: the console prints `null false`.

## Corresponding Android API

`SharedPreferences.Editor.remove(key)` plus `apply()`.

## See also

- [`set()`](set.md): a value of `null` also deletes
- [`clear()`](clear.md): deletes all the keys
