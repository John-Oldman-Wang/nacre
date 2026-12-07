---
type: reference
native: android.os.Build.VERSION
---

# `Build.VERSION` static property

The **`Build.VERSION`** static property is the version information of the Android on this phone: the version number shown to the user, the API level, and the date of the security patch.

The API level is the version number of the Android system interfaces, an integer: 30 is Android 11 and 37 is Android 17. When deciding by system version whether to use a feature, this is what you compare.

## Value

A frozen object with these fields:

| Field | Type | Meaning |
| --- | --- | --- |
| `SDK_INT` | Integer | The API level, such as 37 |
| `RELEASE` | String | The version number shown to the user, such as `'17'` |
| `SECURITY_PATCH` | String | The date of the security patch, `'YYYY-MM-DD'` |
| `CODENAME` | String | `'REL'` for a release; the preview's code name for a preview |
| `RELEASE_OR_CODENAME` | String | `RELEASE` for a release, `CODENAME` for a preview |
| `PREVIEW_SDK_INT` | Integer | 0 for a release; the preview number for a preview |
| `INCREMENTAL` | String | The internal number of this build |
| `BASE_OS` | String | The build this system was updated from; an empty string for the first release |
| `MEDIA_PERFORMANCE_CLASS` | Integer | The media performance class the device declares, such as 33; 0 when none is declared. Available from Android 12 |
| `RELEASE_OR_PREVIEW_DISPLAY` | String | The version shown to the user, readable for previews too. Available from Android 13 |
| `SDK_INT_FULL` | Integer | The API level with the minor version: `SDK_INT × 100000 + minor version`; the second quarterly update (QPR2) of Android 16 is 3600001. Available from Android 16 |

- Readable: yes. Each read returns the same object.
- Writable: no. Assigning to `Build.VERSION` throws `TypeError`; the object is frozen, and assigning to its fields also throws `TypeError`.
- Fields added later are not in the object on older systems: `'SDK_INT_FULL' in Build.VERSION` is `false`, and reading it gives `undefined`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- `SDK_INT`, `RELEASE`, `SECURITY_PATCH`, `CODENAME` and `INCREMENTAL` equal the values of the phone's system properties `ro.build.version.sdk`, `ro.build.version.release`, `ro.build.version.security_patch`, `ro.build.version.codename` and `ro.build.version.incremental` (`SDK_INT` as a number).

## Examples

### Decide by system version whether to use a feature

```js
if (Build.VERSION.SDK_INT >= 31) {
  console.log('Android 12 or later, main chip', Build.SOC_MODEL);
} else {
  console.log('Android 11');
}
console.log('Android ' + Build.VERSION.RELEASE + ', security patch ' + Build.VERSION.SECURITY_PATCH);
```

**Result**: From Android 12 it prints `Android 12 or later, main chip` and the chip model; then it prints the system version and the date of the security patch.

## Corresponding Android API

The static fields of `Build.VERSION`, with the same names. Where the writing differs:

| Java | JS |
| --- | --- |
| `Build.VERSION.SDK_INT >= Build.VERSION_CODES.S` | `Build.VERSION.SDK_INT >= 31` |
| `Build.getMajorSdkVersion(Build.VERSION.SDK_INT_FULL)` | `Math.floor(Build.VERSION.SDK_INT_FULL / 100000)` |
| `Build.getMinorSdkVersion(Build.VERSION.SDK_INT_FULL)` | `Build.VERSION.SDK_INT_FULL % 100000` |

## See also

- [`Build`](../build.md)
- [`Build.getBackportedFixStatus()`](getbackportedfixstatus.md): whether a known issue is fixed on this phone
