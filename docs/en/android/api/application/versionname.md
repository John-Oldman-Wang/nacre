---
type: reference
native: "android.content.pm.PackageInfo#versionName"
---

# `Application`: `versionName` property

The read-only **`versionName`** property is the version name the app shows to users, such as `'1.2.0'`.

## Value

A string, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It comes from `versionName` in the project's `nacre.config.json`. When it isn't set, the project the CLI generates uses `'0.1.0'`.
- It is `null` when the installed package has no version name.
- It doesn't change while the app runs, so there is no change event.
- It can be read even when there is no activity at all.

## Examples

```js
const label = new TextView();
label.text = 'Version ' + (application.versionName ?? 'unknown');
```

**Effect**: For an app whose `versionName` is `1.2.0`, `label` shows "Version 1.2.0" after it is put in an activity.

## Corresponding Android API

`PackageManager.getPackageInfo(packageName, 0).versionName`.

## See also

- [`versionCode`](versioncode.md): the version code programs use to compare which is newer
- [`packageName`](packagename.md)
- [Configure the app](../../guides/project-config.md)
