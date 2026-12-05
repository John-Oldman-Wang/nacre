---
type: reference
native: "android.content.Context#getSharedPreferences"
---

# `Application`: `storage` property

The read-only **`storage`** property is the app's local storage, used for settings and small amounts of state.

## Value

[`SharedPreferences`](../shared-preferences.md).

- Readable: yes. It does not depend on an activity, so you can read it at the top level of `main.js`.
- Writable: no. Assigning to it throws a `TypeError`.
- Every read gives the same object.
- Reading and writing are synchronous: when [`set()`](../shared-preferences/set.md) returns, the new value is already in effect, and the system writes it to the phone's storage in the background. The value is still there after the app's process ends and the app is opened again.

## Examples

```js
application.storage.set('theme', 'dark');
console.log(application.storage.get('theme'));
```

**Result**: the console prints `dark`.

## Corresponding Android API

`Context.getSharedPreferences(name, Context.MODE_PRIVATE)`. The runtime picks the name, and there is only this one in JS.

## See also

- [`SharedPreferences`](../shared-preferences.md): what can be stored and how to read and write
- [`fileSystem`](filesystem.md): the entry point for storing files
- [Save user settings](../../guides/save-settings.md)
