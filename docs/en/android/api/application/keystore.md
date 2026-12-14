---
type: reference
native: "java.security.KeyStore#getInstance(\"AndroidKeyStore\")"
---

# `Application`: `keyStore` property

The read-only **`keyStore`** property is the entry point to `AndroidKeyStore`, used to manage non-exportable AES-GCM keys in secure hardware and perform authenticated encryption and decryption.

## Value

[`KeyStore`](../key-store.md).

- Readable: yes. It does not depend on an activity, so you can read it at the top level of `main.js`.
- Writable: no. Assigning to it throws a `TypeError`.
- Every read gives the same object.

## Examples

```js
await application.keyStore.generateKey('session.key', { overwrite: true });
const { iv, ciphertext } = await application.keyStore.encrypt('session.key', new TextEncoder().encode('hello'));
const plain = await application.keyStore.decrypt('session.key', ciphertext, { iv });
console.log(new TextDecoder().decode(plain));
```

**Result**: the console prints `hello`.

## Corresponding Android API

`java.security.KeyStore.getInstance("AndroidKeyStore")`. There is one shared entry point across the app process.

## See also

- [`KeyStore`](../key-store.md): generating keys, inspecting key info, and encrypting or decrypting
- [`storage`](storage.md): local storage for ciphertext and IVs
