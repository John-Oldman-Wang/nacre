---
type: reference
native: "android.app.Activity#shouldShowRequestPermissionRationale"
---

# `Activity`: `shouldShowRequestPermissionRationale()` method

The **`shouldShowRequestPermissionRationale()`** method returns whether the system suggests explaining to the user why the App needs a permission before asking for it.

## Syntax

```
shouldShowRequestPermissionRationale(permission)
```

### Parameters

**`permission`**

A string, the full name of the permission, like `'android.permission.CAMERA'`. A value that is not a string is converted with `String()`; `null` and `undefined` give the empty string.

### Return value

A boolean:

- `true`: the user has denied this permission once. Before asking again, explain in the App's own UI why it is needed.
- `false`: everything else. Never asked, already granted, and not declared by the App are all `false`. It is also `false` when the user has denied it twice and Android no longer shows the dialog. **The last case is not verified on a device.**

### Exceptions

**`TypeError`**

- No argument passed: `Failed to execute 'shouldShowRequestPermissionRationale' on 'Activity': 1 argument required, but only 0 present.`
- The permission name is the empty string: `Failed to execute 'shouldShowRequestPermissionRationale' on 'Activity': the permission name is empty`

**`DOMException`**

Called after the activity is destroyed, it throws `InvalidStateError`: `Failed to execute 'shouldShowRequestPermissionRationale' on 'Activity': the activity has been destroyed`.

## Description

- "Never asked" and "denied twice" both read `false`, so this value alone cannot tell them apart. To tell them apart, read it again after [`requestPermissions()`](requestpermissions.md) gives `'denied'`: if it is still `false`, the dialog did not show, and the user can only turn the permission on in the system settings.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const camera = 'android.permission.CAMERA';
  if (activity.shouldShowRequestPermissionRationale(camera)) {
    console.log('Explain first why the camera is needed');
  } else {
    console.log('Ask right away');
  }
});
```

**Result**: before the user has been asked for the camera permission, the console prints `Ask right away`; after they have denied it once, it prints `Explain first why the camera is needed`.

## Corresponding Android API

`Activity.shouldShowRequestPermissionRationale(permission)`.

## See also

- [Requesting runtime permissions](../../guides/permissions.md#explaining-why-the-permission-is-needed)
- [`requestPermissions()`](requestpermissions.md): ask the user
- [`checkSelfPermission()`](../application/checkselfpermission.md): whether the App has a permission now
