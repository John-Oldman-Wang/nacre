// Runtime permissions: whether the App has one (application.checkSelfPermission), asking the user
// (activity.requestPermissions) and whether to explain first
// (activity.shouldShowRequestPermissionRationale).
//
// Permission names are the full names, the same strings written in nacre.config.json's
// permissions: 'android.permission.CAMERA'. Android sends no event when a permission changes:
// revoking one in Settings ends the App's process, granting one there says nothing, so read the
// state again when it matters (on the activity's resume, say).

/** Whether the App has a permission, Java's `PERMISSION_GRANTED` / `PERMISSION_DENIED`. */
type PermissionResult = 'granted' | 'denied';

interface Application {
  /**
   * Whether the App has this permission now. A permission that is not declared in the App's
   * manifest, or that the system does not have, is `'denied'`.
   *
   * @param permission The full name, like `'android.permission.CAMERA'`. Converted to a string; an
   *   empty name throws a `TypeError`.
   */
  checkSelfPermission(permission: string): PermissionResult;
}

interface Activity {
  /**
   * Asks the user for these permissions with the system's dialog. Fulfills with one key per name,
   * in the order asked (a name given twice appears once). When every one is already granted it
   * fulfills without showing anything. Closing the dialog without answering counts as `'denied'`.
   *
   * Throws on the spot: a `TypeError` when `permissions` is not an iterable of names or a name is
   * not declared in the App's manifest (nothing is asked), a `RangeError` when it is empty, an
   * `InvalidStateError` `DOMException` when the activity is destroyed or another request on it is
   * still waiting. Rejects with an `AbortError` `DOMException` when the activity is destroyed
   * before the user answers, or Android cancels the request.
   *
   * @param permissions Full names, like `['android.permission.CAMERA']`. Each must be in
   *   `permissions` in nacre.config.json, or added by a library's manifest.
   */
  requestPermissions(permissions: Iterable<string>): Promise<Record<string, PermissionResult>>;
  /**
   * Whether the system suggests explaining why the App needs this permission before asking for it:
   * `true` after the user has denied it once. `false` when it was never asked, is granted, or the
   * user denied it twice (Android then stops showing the dialog).
   *
   * Throws an `InvalidStateError` `DOMException` when the activity is destroyed.
   *
   * @param permission The full name. Converted to a string; an empty name throws a `TypeError`.
   */
  shouldShowRequestPermissionRationale(permission: string): boolean;
}
