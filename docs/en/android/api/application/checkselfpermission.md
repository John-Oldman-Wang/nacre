---
type: reference
native: "android.content.Context#checkSelfPermission"
---

# `Application`: `checkSelfPermission()` method

The **`checkSelfPermission()`** method returns whether the App has a permission right now.

## Syntax

```
checkSelfPermission(permission)
```

### Parameters

**`permission`**

A string, the full name of the permission, like `'android.permission.CAMERA'`, the same as written in `permissions` in `nacre.config.json`. A value that is not a string is converted with `String()`; `null` and `undefined` give the empty string.

### Return value

A string:

- `'granted'`: the App has the permission.
- `'denied'`: the App does not have the permission. A permission the App does not declare, or one the system does not have, is also `'denied'`.

### Exceptions

**`TypeError`**

- No argument passed: `Failed to execute 'checkSelfPermission' on 'Application': 1 argument required, but only 0 present.`
- The permission name is the empty string: `Failed to execute 'checkSelfPermission' on 'Application': the permission name is empty`

## Description

- A permission the App has as soon as it is installed (like `android.permission.INTERNET` for the network) reads `'granted'`. A permission the user has to agree to (camera, microphone, location and the like) starts out `'denied'`; ask the user for it with [`requestPermissions()`](../activity/requestpermissions.md).
- The user can grant and revoke the App's permissions in the system settings. When one is granted, the App gets no notification; call `checkSelfPermission()` again and it reads `'granted'`. When one is revoked, the system ends the App's process, and when the user opens the App again it starts over from `main.js`. So read it every time before using the permission, for example in the activity's [`resume`](../activity/resume-event.md), not only at startup.
- The answer is the App's, the same whichever activity asks. It can be called with no activity at all.

## Examples

```js
const state = application.checkSelfPermission('android.permission.CAMERA');
console.log(state);
```

**Result**: when `permissions` in `nacre.config.json` lists `android.permission.CAMERA` and the user has not been asked yet, the console prints `denied`.

## Corresponding Android API

`Context.checkSelfPermission(permission)`. Java returns the integers `PackageManager.PERMISSION_GRANTED` and `PERMISSION_DENIED`; in JS they are `'granted'` and `'denied'`. In Java activities have this method too (an activity is also a `Context`) and give the same answer as the App; in JS it is only on `application`.

## See also

- [Requesting runtime permissions](../../guides/permissions.md)
- [`requestPermissions()`](../activity/requestpermissions.md): ask the user
- [`shouldShowRequestPermissionRationale()`](../activity/shouldshowrequestpermissionrationale.md): whether to explain to the user first
- [Configuring the app](../../guides/project-config.md#declaring-permissions): declaring permissions in `nacre.config.json`
