---
type: reference
web: CryptoKey.type
---

# `CryptoKey`: `type` property

The **`type`** property is the kind of key.

## Value

A string. Readable: yes; writable: no, assigning to it throws `TypeError`.

The algorithms `crypto.subtle` has (AES, HMAC, PBKDF2, HKDF) all use a single key, the same one for encrypting and decrypting or for signing and verifying, so it is always `'secret'`.

## Examples

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 128 }, false, ['encrypt']);
  console.log(key.type);
}
main();
```

**Result**: logs `secret`.

## Differences from the web

Same as the web.

## See also

- [`CryptoKey`](../crypto-key.md)
