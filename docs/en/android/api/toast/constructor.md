---
type: reference
native: "android.widget.Toast#Toast()"
---

# `Toast()` constructor

The **`Toast()`** constructor creates a [`Toast`](../toast.md) from an options object.

## Syntax

```
new Toast({ text })
new Toast({ text, duration })
```

### Parameters

Each member of options is also a property of the same name; see each property's page for values, defaults and effects. A member whose value is `undefined` is treated as not given.

**`options.text`**

Required. The text to show, converted with `String()`; `null` gives an empty string. See [`text`](text.md).

**`options.duration`**

`'short'` or `'long'`. Defaults to `'short'`. See [`duration`](duration.md).

### Return value

A new `Toast`, not yet handed to the system. Call [`show()`](show.md) to show it.

### Exceptions

All error messages begin with `Failed to construct 'Toast': `; only the second half is listed below.

**`TypeError`**

- No argument: `1 argument required, but only 0 present.`
- The argument is not an object (for example `5`): `parameter 1 is not of type 'object'.`
- No `text` (including an argument of `null` or `{}`): `required member text is undefined.`
- A misspelled `duration`: `duration has no value "medium"; expected one of: short / long`.
- Calling `Toast()` without `new`: throws `TypeError`.

## Examples

```js
const hint = new Toast({ text: 'Copied' });
console.log(hint.text, hint.duration);
```

**Result**: The console prints `Copied short`.

```js
try {
  // @ts-expect-error a misspelled duration
  new Toast({ text: 'Copied', duration: 'medium' });
} catch (err) {
  console.log(String(err));
}
```

**Result**: The console prints `TypeError: Failed to construct 'Toast': duration has no value "medium"; expected one of: short / long`.

## Corresponding Android API

`Toast.makeText(Context, CharSequence, int)`, or `new Toast(Context)` followed by `setText()`. In JS no context is passed; the runtime uses the App's. The duration is a name, not the integers `LENGTH_SHORT` and `LENGTH_LONG`.

## See also

- [`Toast`](../toast.md)
- [`show()`](show.md): hand it to the system to show
