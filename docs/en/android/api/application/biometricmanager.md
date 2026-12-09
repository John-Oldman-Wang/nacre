---
type: reference
native: "android.content.Context#getSystemService"
---

# `Application`: `biometricManager` property

The read-only **`biometricManager`** property is the app's [`BiometricManager`](../biometric-manager.md): whether a fingerprint, the face or the screen lock can be used to verify the user, what the system calls these authenticators, and when the user last authenticated successfully.

## Value

A `BiometricManager`.

- Readable: yes. Every read returns the same object; `application.biometricManager === application.biometricManager` is `true`.
- Writable: no.
- It can be read at the top level of `main.js`, with no need to wait for an activity.
- Reading this property doesn't need any permission. Before calling its methods, declare `android.permission.USE_BIOMETRIC` in `permissions` in `nacre.config.json`.

## Examples

```js
const manager = application.biometricManager;
console.log(manager instanceof BiometricManager, manager === application.biometricManager);
```

**Result**: The console prints `true true`.

## Corresponding Android API

`Context.getSystemService(BiometricManager.class)`.

## See also

- [`BiometricManager`](../biometric-manager.md)
- [Authenticating the user with a fingerprint, the face or the screen lock](../../guides/biometrics.md)
