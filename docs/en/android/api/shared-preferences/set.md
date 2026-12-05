---
type: reference
native: "android.content.SharedPreferences.Editor#putString"
---

# `SharedPreferences`: `set()` method

The **`set()`** method writes a key in the storage. A value of `null` deletes the key.

## Syntax

```
set(key, value)
```

### Parameters

**`key`**

The key name, a string.

**`value`**

The value to store: a string, finite number, boolean, array or plain object, and inside arrays and objects only these kinds too. For the full rules, see [Which values can be stored](../shared-preferences.md#which-values-can-be-stored).

When it is `null`, the key is deleted, the same as [`remove()`](remove.md).

### Return value

`undefined`.

- When it returns, the new value is already in effect, and [`get()`](get.md) right after it reads the new value. The system writes to the phone's storage in the background.
- What is stored is the value at this moment. Changing the object you passed in afterward does not change the stored value.
- When the value written differs from the old one, [`change`](change-event.md) is dispatched in the next turn. Writing the same value as before does not dispatch.

### Exceptions

When it throws, the key keeps its old value.

**`TypeError`**

- `key` is not a string: `set: key must be a string`.
- `value` is `undefined`: `set: value is undefined; pass null to remove the key`.

**`DOMException`**

`name` is `'DataCloneError'`: `value` contains something that cannot be stored. The message starts with where the problem is: `set("key name")` followed by the property name of an object (`.self`) or the index of an array (`[1]`). With the key name `prefs`:

| What was stored | Message |
| --- | --- |
| `NaN`, `Infinity` | `set("prefs"): NaN and Infinity cannot be stored` |
| A function | `set("prefs"): function cannot be stored; only strings, finite numbers, booleans, arrays and plain objects of those` |
| Symbol, BigInt | The same, with `function` replaced by `symbol`, `bigint` |
| `Date`, `Map`, an instance of your own class, a view | `set("prefs"): only plain objects can be stored, got Date`, where what follows `got` is its class name |
| `null` in an array, such as `[1, null]` | `set("prefs")[1]: null cannot be stored; only strings, finite numbers, booleans, arrays and plain objects of those` |
| `undefined` in an array | `set("prefs")[1]: undefined cannot be stored; only …`, the second half the same as above |
| A string with an unpaired surrogate, such as `'a\ud800'` | `set("prefs"): strings with an unpaired surrogate cannot be stored` |
| An object that references itself, such as `o.self = o` | `set("prefs").self: circular structures cannot be stored` |

A property whose value is `undefined` in an object is not an error and is treated as not written: storing `{ a: undefined, b: 1 }` reads back `{ b: 1 }`.

## Examples

```js
const storage = application.storage;
storage.set('settings', { fontSize: 16, darkMode: false, recent: ['a', 'b'] });
const settings = storage.get('settings');
console.log(JSON.stringify(settings));
```

**Result**: the console prints `{"fontSize":16,"darkMode":false,"recent":["a","b"]}`.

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

**Result**: the console prints `DataCloneError keep`. A value that cannot be stored throws on the spot, and the old value is still there. Store a time as a number: `storage.set('lastSync', Date.now())`.

## Corresponding Android API

`SharedPreferences.Editor.putString(key, json)` plus `apply()`. The value is encoded as JSON text first and then stored, so you do not pick `putInt` or `putBoolean` by type, and you do not get an `Editor` and call `apply()` yourself. `null` corresponds to `Editor.remove(key)`.

## See also

- [`get()`](get.md): read it back
- [`remove()`](remove.md): delete
- [`change`](change-event.md): the event after a value changes
- [Which values can be stored](../shared-preferences.md#which-values-can-be-stored)
