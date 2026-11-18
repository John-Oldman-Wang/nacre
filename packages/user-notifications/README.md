# `@nacrejs/user-notifications`

Nacre's notification capability: sending local notifications, plus events when a notification arrives while the app is in the foreground and when the user taps a notification. **`UNUserNotificationCenter` exists only when this package is installed.**

```
packages/user-notifications/
├─ index.d.ts                            types: UNUserNotificationCenter, and the content, trigger and request values
├─ nacre-ios.json                        manifest: this is a capability package, and the name of its framework
└─ NacreUserNotifications.xcframework/   the prebuilt framework (a build product, not committed)
```

The source isn't here but in `ios/Capabilities/UserNotifications/`: `ios/` holds the source, `packages/` holds what ships.

## Usage

See the [API reference](../../docs/api/un-user-notification-center.md). Two steps:

1. Install this package.
2. Add the line `/// <reference types="@nacrejs/user-notifications" />` at the top of the entry file.

No usage description goes in `nacre.config.json`: the prompt that asks the user to allow notifications uses the system's own wording.

## Why it is a package

It needs no usage description and no entitlement. It is a separate package because as soon as it is loaded, it installs itself as the notification center's delegate: the system requires the delegate to be in place before the app finishes launching, otherwise the tap that launches the app from a notification is never received. The whole process has only one such slot, and an app that doesn't send notifications shouldn't occupy it.

When other native code in the app has already installed a notification center delegate, this package doesn't replace it: every callback is forwarded to it as is.

## When it isn't installed

| | |
| --- | --- |
| Generated project | `NacreUserNotifications.framework` isn't embedded; the build product doesn't contain it, and nothing touches the notification center's delegate |
| Runtime | The `UNUserNotificationCenter`, `UNMutableNotificationContent`, `UNNotificationRequest` family of classes isn't on the global object |
| Type checking | `UNUserNotificationCenter.currentNotificationCenter()` reports `Cannot find name 'UNUserNotificationCenter'` |
