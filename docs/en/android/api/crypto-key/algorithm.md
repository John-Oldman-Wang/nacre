---
type: reference
web: CryptoKey.algorithm
---

# `CryptoKey`: `algorithm` property

The **`algorithm`** property is the key's algorithm and its parameters.

## Value

A plain object. Readable: yes; writable: no, assigning to it throws `TypeError`. Every read gives the same object; changing that object's contents doesn't affect the key.

| Key | Value |
| --- | --- |
| AES | `{ name, length }`: `name` is `'AES-GCM'`, `'AES-CBC'`, `'AES-CTR'` or `'AES-KW'`, and `length` is 128, 192 or 256 (bits) |
| HMAC | `{ name: 'HMAC', hash: { name }, length }`: `hash.name` is the digest algorithm, and `length` is the key length (bits) |
| PBKDF2, HKDF | `{ name: 'PBKDF2' }`, `{ name: 'HKDF' }` |

`name` is always the standard spelling: a key created with `'aes-gcm'` reads as `'AES-GCM'` here.

## Examples

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'hmac', hash: 'sha-384' }, false, ['sign']);
  console.log(JSON.stringify(key.algorithm));
}
main();
```

**Result**: logs `{"name":"HMAC","hash":{"name":"SHA-384"},"length":1024}`.

## Differences from the web

Same as the web.

## See also

- [`CryptoKey`](../crypto-key.md)
