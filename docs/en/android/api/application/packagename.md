---
type: reference
native: "android.content.Context#getPackageName"
---

# `Application`: `packageName` property

The read-only **`packageName`** property is the app's package name, such as `'com.example.shop'`. The package name is the app's unique identifier in the system and in app stores.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It comes from `applicationId` in the project's `nacre.config.json`.
- It doesn't change while the app runs, so there is no change event.
- It can be read even when there is no activity at all.

## Examples

```js
console.log(application.packageName);
```

**Result**: An app whose `applicationId` is `com.example.shop` prints `com.example.shop`.

## Corresponding Android API

`Context.getPackageName()`.

## See also

- [`versionName`](versionname.md), [`versionCode`](versioncode.md)
- [Configure the app](../../guides/project-config.md): `applicationId` in `nacre.config.json`
