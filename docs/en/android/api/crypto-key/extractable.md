---
type: reference
web: CryptoKey.extractable
---

# `CryptoKey`: `extractable` property

The **`extractable`** property tells whether [`exportKey()`](../subtle-crypto/exportkey.md) and [`wrapKey()`](../subtle-crypto/wrapkey.md) can get at the key bytes.

## Value

A boolean. Readable: yes; writable: no, assigning to it throws `TypeError`. Set by the `extractable` argument when the key is created, and never changes.

- `true`: the key can be exported.
- `false`: the key can't be exported; `exportKey()` and `wrapKey()` reject with `InvalidAccessError` (`the key is not extractable`). The key still works for encrypting, signing and deriving.

PBKDF2 and HKDF keys are always `false`.

## Examples

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 128 }, false, ['encrypt']);
  console.log(key.extractable);
  try {
    await crypto.subtle.exportKey('raw', key);
  } catch (err) {
    console.log(/** @type {DOMException} */ (err).name);
  }
}
main();
```

**Result**: logs `false`, then `InvalidAccessError`.

## Differences from the web

Same as the web.

## See also

- [`CryptoKey`](../crypto-key.md)
