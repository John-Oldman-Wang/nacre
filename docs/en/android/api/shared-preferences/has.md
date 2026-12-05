---
type: reference
native: "android.content.SharedPreferences#contains"
---

# `SharedPreferences`: `has()` method

The **`has()`** method checks whether the storage has a key.

## Syntax

```
has(key)
```

### Parameters

**`key`**

The key name, a string.

### Return value

A boolean. A key that was written and not yet deleted is `true`; any other is `false`.

It is also `true` when the stored value is `false`, `0` or `''`: it only looks at whether the key exists, not at the value.

### Exceptions

**`TypeError`**

`key` is not a string: `has: key must be a string`.

## Examples

```js
const storage = application.storage;
storage.set('onboarded', false);
console.log(storage.has('onboarded'), storage.has('neverWritten'));
```

**Result**: the console prints `true false`.

## Corresponding Android API

`SharedPreferences.contains(key)`.

## See also

- [`get()`](get.md): reads the value; `null` if there is none
- [`keys()`](keys.md): all the keys
