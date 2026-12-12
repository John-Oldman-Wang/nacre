---
type: reference
web: CryptoKey.type
---

# `CryptoKey`: `type` property

The **`type`** property is the kind of key.

## Value

A string. Readable: yes; writable: no, assigning to it throws `TypeError`.

- `'secret'`: a symmetric key (AES, HMAC, PBKDF2, HKDF), where the same key is used to encrypt and decrypt or sign and verify.
- `'public'`: the public key of an asymmetric pair (RSA, EC, Ed25519, X25519), used to encrypt, verify signatures, wrap keys or act as the peer key in `ECDH` / `X25519`.
- `'private'`: the private key of an asymmetric pair (RSA, EC, Ed25519, X25519), used to decrypt, sign, unwrap keys or derive bits.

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
