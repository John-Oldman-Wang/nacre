---
type: reference
native: "android.app.Activity#requestPermissions"
---

# `Activity`: `requestPermissions()` method

The **`requestPermissions()`** method asks the user for permissions with the system's dialog and returns a `Promise` that fulfills with the result for each permission once the user has answered.

Runtime permissions are the permissions the user has to agree to, like the camera, the microphone and location. The App first declares them in `permissions` in `nacre.config.json`, then asks the user when it needs them.

## Syntax

```
requestPermissions(permissions)
```

### Parameters

**`permissions`**

An array of full permission names, like `['android.permission.CAMERA']`. Other iterable objects (a `Set`, say) work too; a string does not count. Each item is converted with `String()`. A name written twice is asked once.

Every permission must be declared in `permissions` in `nacre.config.json`, or by a library the App uses in its own manifest.

### Return value

A `Promise<object>`. Once the user has answered it fulfills with an object: the keys are the permission names asked, in the order asked; each value is `'granted'` (agreed) or `'denied'` (not agreed), for example `{ 'android.permission.CAMERA': 'granted', 'android.permission.RECORD_AUDIO': 'denied' }`.

The user not agreeing is not an error: the `Promise` still fulfills, with `'denied'`. It rejects in these two cases, with a `DOMException` whose `name` is `AbortError`:

- The activity was destroyed before the user answered.
- The system cancelled the request: other code in the App asked for permissions on this activity at the same time.

### Exceptions

These are thrown on the spot, when it is called, and nothing is asked.

**`TypeError`**

- No argument passed: `Failed to execute 'requestPermissions' on 'Activity': 1 argument required, but only 0 present.`
- `permissions` is not an array or another iterable object: `Failed to execute 'requestPermissions' on 'Activity': expected an array of permission names, got "android.permission.CAMERA"` (after `got` comes the value passed).
- A permission is not declared: `Failed to execute 'requestPermissions' on 'Activity': "android.permission.READ_CALENDAR" is not declared in the App's manifest; add it to "permissions" in nacre.config.json. Declared: …`. After `Declared:` come all the permissions the App declares, separated by ` / `, including those libraries declare.

**`RangeError`**

- `permissions` is empty: `Failed to execute 'requestPermissions' on 'Activity': at least one permission name is required`

**`DOMException`**

- The activity is already destroyed, `InvalidStateError`: `Failed to execute 'requestPermissions' on 'Activity': the activity has been destroyed`
- The previous request on this activity is still waiting for the user's answer, `InvalidStateError`: `Failed to execute 'requestPermissions' on 'Activity': another permission request on this activity is still waiting for its answer`. Android allows only one request at a time on an activity; ask again once the previous `Promise` has fulfilled or rejected.

## Description

- When every permission asked is already granted, no dialog shows and the `Promise` fulfills right away, with every value `'granted'`.
- The dialog is the system's and covers the activity. While it shows the activity loses input focus: [`hasWindowFocus`](haswindowfocus.md) becomes `false` and the activity gets [`blur`](blur-event.md); after it closes the activity gets [`focus`](focus-event.md).
- When several permissions are asked at once, the system asks about them one at a time and fulfills only after all are answered. **Not verified on a device.**
- A permission the App has as soon as it is installed (like `android.permission.INTERNET`) shows no dialog; its result is `'granted'`.
- After the user denies once, asking again still shows the dialog. After they deny twice, Android no longer shows it and the request gives `'denied'` right away, and the user can only turn it on in the system settings; this part is **not verified on a device**. To decide whether to explain to the user first, see [`shouldShowRequestPermissionRationale()`](shouldshowrequestpermissionrationale.md).
- Special permissions like drawing over other apps, exact alarms and access to all files are turned on by the user in the system settings; they cannot be asked for with this method, and their result is `'denied'`. **Not verified on a device.**
- If the system ends the App's process before the result arrives (say, the user changed a permission in the settings while the dialog was showing), the result is lost, and when the user opens the App again it starts over from `main.js`.

## Examples

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const result = await activity.requestPermissions(['android.permission.CAMERA']);
  console.log(result['android.permission.CAMERA']);
});
```

**Result**: once the activity is created the system's dialog asks the user whether to allow the App to take pictures. If the user allows it, the console prints `granted`; if they deny it, it prints `denied`.

Declare it in `nacre.config.json` first:

```json
{
  "permissions": ["android.permission.CAMERA"]
}
```

## Corresponding Android API

`Activity.requestPermissions(permissions, requestCode)`, with the result in the activity's `onRequestPermissionsResult(requestCode, permissions, grantResults)`. In JS there is no `requestCode`; the result is the object the `Promise` fulfills with, and its values are `'granted'` and `'denied'` instead of `PERMISSION_GRANTED` and `PERMISSION_DENIED`. In Java, asking a second time while a request is running gives the second one an empty result; in JS it throws `InvalidStateError` on the spot. In Java, asking for a permission that is not declared gives `PERMISSION_DENIED` right away; in JS it throws `TypeError` on the spot.

## See also

- [Requesting runtime permissions](../../guides/permissions.md)
- [`checkSelfPermission()`](../application/checkselfpermission.md): whether the App has a permission now
- [`shouldShowRequestPermissionRationale()`](shouldshowrequestpermissionrationale.md): whether to explain to the user first
- [Configuring the app](../../guides/project-config.md#declaring-permissions): declaring permissions in `nacre.config.json`
