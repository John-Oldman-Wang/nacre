---
type: reference
native: "android.content.SharedPreferences#getAll"
---

# `SharedPreferences`: `keys()` method

The **`keys()`** method returns all the keys in the storage.

## Syntax

```
keys()
```

### Parameters

None.

### Return value

An array of strings.

- The order is not fixed and is not the order of writing. If you need an order, sort them yourself.
- Each call returns a new array. Changing it does not affect the storage.
- Returns an empty array when the storage is empty.

## Examples

```js
const storage = application.storage;
for (const key of storage.keys()) {
  if (key.startsWith('cache.')) storage.remove(key);
}
console.log(storage.keys().filter((key) => key.startsWith('cache.')).length);
```

**Result**: the console prints `0`. All keys starting with `cache.` are deleted, and the other keys are left alone.

## Corresponding Android API

`SharedPreferences.getAll().keySet()`. Only the keys are given here; to get a value, read it with [`get()`](get.md).

## See also

- [`has()`](has.md): checks whether a key exists
- [`clear()`](clear.md): deletes all the keys
